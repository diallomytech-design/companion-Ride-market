-- Stripe payment integration for the ride-offer booking flow.
--
-- Payment model: authorize (hold) the passenger's card when they request to
-- book, capture the charge only when the driver accepts, release the hold if
-- the driver declines or the passenger cancels while still pending. This
-- requires all ride_offers/payments writes to happen server-side (Edge
-- Functions, via the Stripe API) instead of directly from the client, since
-- only the server can be trusted to have actually verified a real Stripe
-- authorization before letting an offer exist.
--
-- Security-critical: `ride_offers` currently has an open "Passengers can
-- create offers" INSERT policy (see 20240703000002_offers_and_security.sql).
-- If that stays reachable, a passenger could insert an offer directly and
-- skip payment entirely. This migration revokes INSERT on `ride_offers` from
-- `authenticated` — the only way an offer can be created from now on is via
-- create_ride_offer_with_payment() below, called from the confirm-ride-offer
-- Edge Function after a real Stripe authorization is verified.

-- ============================================================================
-- PART 1: payments table
-- ============================================================================

CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ride_offer_id UUID NOT NULL REFERENCES ride_offers(id) ON DELETE CASCADE,
  passenger_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  stripe_payment_intent_id TEXT NOT NULL UNIQUE,
  amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
  status TEXT NOT NULL DEFAULT 'requires_capture'
    CHECK (status IN ('requires_capture', 'captured', 'canceled', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_payments_ride_offer_id ON payments(ride_offer_id);
CREATE INDEX idx_payments_passenger_id ON payments(passenger_id);

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Passengers can see their own payment records (e.g. for a future payment
-- history view) but never write to them directly — every write happens via
-- a service_role Edge Function that has already talked to the real Stripe API.
CREATE POLICY "Passengers can view their own payments" ON payments
  FOR SELECT USING (auth.uid() = passenger_id);

REVOKE INSERT, UPDATE ON payments FROM authenticated, anon;

CREATE TRIGGER payments_updated_at
  BEFORE UPDATE ON payments FOR EACH ROW
  EXECUTE FUNCTION handle_user_update();

-- ============================================================================
-- PART 2: users.stripe_customer_id — cache each user's Stripe Customer id
-- ============================================================================

ALTER TABLE users ADD COLUMN stripe_customer_id TEXT;

-- ============================================================================
-- PART 3: ride_offers — add 'payment_failed' status, close the direct-insert bypass
-- ============================================================================

ALTER TABLE ride_offers DROP CONSTRAINT ride_offers_status_check;
ALTER TABLE ride_offers ADD CONSTRAINT ride_offers_status_check
  CHECK (status IN ('pending', 'accepted', 'declined', 'expired', 'cancelled', 'payment_failed'));

-- The security-critical line: an offer can now only ever be created by
-- create_ride_offer_with_payment() (service_role only, below), never directly
-- by a passenger's client.
REVOKE INSERT ON ride_offers FROM authenticated;

-- ============================================================================
-- PART 4: SECURITY DEFINER functions, service_role only
--
-- Each takes the caller's identity as an explicit parameter rather than
-- reading auth.uid() — these are always invoked from Edge Functions using the
-- service_role client (which has no end-user JWT/auth.uid() context), after
-- the Edge Function has already verified the real caller's identity from
-- their JWT. Same pattern as admin_review_driver_documents.
-- ============================================================================

-- Creates a ride_offers row and its linked payments row atomically, only
-- after the caller (the confirm-ride-offer Edge Function) has verified a
-- real Stripe PaymentIntent is authorized (requires_capture).
CREATE OR REPLACE FUNCTION public.create_ride_offer_with_payment(
  p_ride_id UUID,
  p_passenger_user_id UUID,
  p_driver_id UUID,
  p_offered_price DECIMAL,
  p_seats_requested INTEGER,
  p_message TEXT,
  p_stripe_payment_intent_id TEXT,
  p_amount DECIMAL
) RETURNS ride_offers
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_ride rides%ROWTYPE;
  v_offer ride_offers%ROWTYPE;
BEGIN
  SELECT * INTO v_ride FROM rides WHERE id = p_ride_id AND status = 'active';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ride not found or not active' USING ERRCODE = 'P0002';
  END IF;
  IF v_ride.seats_available < 1 THEN
    RAISE EXCEPTION 'This ride has no seats available' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO ride_offers (ride_id, passenger_id, driver_id, offered_price, seats_requested, message, status)
  VALUES (p_ride_id, p_passenger_user_id, p_driver_id, p_offered_price, p_seats_requested, p_message, 'pending')
  RETURNING * INTO v_offer;

  INSERT INTO payments (ride_offer_id, passenger_id, stripe_payment_intent_id, amount, status)
  VALUES (v_offer.id, p_passenger_user_id, p_stripe_payment_intent_id, p_amount, 'requires_capture');

  RETURN v_offer;
END;
$$;

REVOKE ALL ON FUNCTION public.create_ride_offer_with_payment(UUID, UUID, UUID, DECIMAL, INTEGER, TEXT, TEXT, DECIMAL) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.create_ride_offer_with_payment(UUID, UUID, UUID, DECIMAL, INTEGER, TEXT, TEXT, DECIMAL) TO service_role;

-- Same logic as the existing accept_ride_offer(p_offer_id) RPC, parameterized
-- by an explicit driver user id instead of auth.uid(). The original
-- accept_ride_offer(p_offer_id) is left in place, unused — not dropped.
CREATE OR REPLACE FUNCTION public.accept_ride_offer_as(p_offer_id UUID, p_driver_user_id UUID)
RETURNS trips
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_offer ride_offers%ROWTYPE;
  v_ride rides%ROWTYPE;
  v_trip trips%ROWTYPE;
BEGIN
  SELECT * INTO v_offer FROM ride_offers WHERE id = p_offer_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Offer not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_offer.status <> 'pending' THEN
    RAISE EXCEPTION 'Offer is no longer pending' USING ERRCODE = 'P0001';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM drivers d WHERE d.id = v_offer.driver_id AND d.user_id = p_driver_user_id) THEN
    RAISE EXCEPTION 'Not authorized to accept this offer' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_ride FROM rides WHERE id = v_offer.ride_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ride not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_ride.seats_available < v_offer.seats_requested THEN
    UPDATE ride_offers SET status = 'expired', responded_at = CURRENT_TIMESTAMP WHERE id = p_offer_id;
    RAISE EXCEPTION 'Not enough seats available for this offer' USING ERRCODE = 'P0001';
  END IF;

  UPDATE rides SET seats_available = seats_available - v_offer.seats_requested, updated_at = CURRENT_TIMESTAMP
  WHERE id = v_ride.id;

  INSERT INTO trips (passenger_id, driver_id, ride_id, from_location, to_location,
                      departure_time, arrival_time, final_price, status)
  VALUES (v_offer.passenger_id, v_ride.driver_id, v_ride.id, v_ride.from_location, v_ride.to_location,
          v_ride.departure_time, v_ride.arrival_time, v_offer.offered_price * v_offer.seats_requested, 'confirmed')
  RETURNING * INTO v_trip;

  UPDATE ride_offers SET status = 'accepted', responded_at = CURRENT_TIMESTAMP,
    trip_id = v_trip.id, updated_at = CURRENT_TIMESTAMP
  WHERE id = p_offer_id;

  UPDATE ride_offers SET status = 'expired', responded_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
  WHERE ride_id = v_ride.id AND status = 'pending' AND id <> p_offer_id
    AND (SELECT seats_available FROM rides WHERE id = v_ride.id) <= 0;

  RETURN v_trip;
END;
$$;

REVOKE ALL ON FUNCTION public.accept_ride_offer_as(UUID, UUID) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.accept_ride_offer_as(UUID, UUID) TO service_role;

-- Used for both driver-decline (p_new_status='declined') and passenger-cancel
-- (p_new_status='cancelled'). Only transitions a still-pending offer. Does
-- NOT touch Stripe/payments — the calling Edge Function cancels the
-- PaymentIntent itself and updates payments.status separately.
CREATE OR REPLACE FUNCTION public.cancel_ride_offer_as(
  p_offer_id UUID,
  p_actor_user_id UUID,
  p_new_status TEXT
) RETURNS ride_offers
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_offer ride_offers%ROWTYPE;
BEGIN
  IF p_new_status NOT IN ('declined', 'cancelled') THEN
    RAISE EXCEPTION 'Invalid status for cancel_ride_offer_as' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_offer FROM ride_offers WHERE id = p_offer_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Offer not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_offer.status <> 'pending' THEN
    RAISE EXCEPTION 'Offer is no longer pending' USING ERRCODE = 'P0001';
  END IF;

  IF p_new_status = 'declined' THEN
    IF NOT EXISTS (SELECT 1 FROM drivers d WHERE d.id = v_offer.driver_id AND d.user_id = p_actor_user_id) THEN
      RAISE EXCEPTION 'Not authorized to decline this offer' USING ERRCODE = '42501';
    END IF;
  ELSE
    IF v_offer.passenger_id <> p_actor_user_id THEN
      RAISE EXCEPTION 'Not authorized to cancel this offer' USING ERRCODE = '42501';
    END IF;
  END IF;

  UPDATE ride_offers SET status = p_new_status, responded_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
  WHERE id = p_offer_id
  RETURNING * INTO v_offer;

  RETURN v_offer;
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_ride_offer_as(UUID, UUID, TEXT) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.cancel_ride_offer_as(UUID, UUID, TEXT) TO service_role;

-- Compensating function for the rare case where a driver's accept succeeds
-- (trip created, seats decremented) but the subsequent Stripe capture fails
-- (e.g. the card was closed in the interim). Reverts the trip and seat count,
-- and marks the offer with a distinct terminal state so it's never confused
-- with a normal passenger-initiated cancellation.
CREATE OR REPLACE FUNCTION public.revert_offer_payment_failure(p_offer_id UUID, p_trip_id UUID)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_trip trips%ROWTYPE;
BEGIN
  SELECT * INTO v_trip FROM trips WHERE id = p_trip_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Trip not found' USING ERRCODE = 'P0002';
  END IF;

  UPDATE trips SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = p_trip_id;

  UPDATE rides SET seats_available = seats_available + (
    SELECT seats_requested FROM ride_offers WHERE id = p_offer_id
  ), updated_at = CURRENT_TIMESTAMP
  WHERE id = v_trip.ride_id;

  UPDATE ride_offers SET status = 'payment_failed', updated_at = CURRENT_TIMESTAMP WHERE id = p_offer_id;
END;
$$;

REVOKE ALL ON FUNCTION public.revert_offer_payment_failure(UUID, UUID) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.revert_offer_payment_failure(UUID, UUID) TO service_role;
