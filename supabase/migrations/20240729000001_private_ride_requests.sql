-- "Book the entire car" — lets a passenger's ride_requests row ask for
-- exclusive use of whatever vehicle a driver posts for it, so the driver is
-- paid for every seat rather than risking a near-empty car for a one-seat
-- fare on a trip they made specially for this request.
--
-- Companion piece to 20240728000001_ride_requests.sql. Two parts:
--   1. ride_requests.ride_type — passenger's stated intent at request time.
--   2. rides.reserved_for_request_id / reserved_until — the actual
--      enforcement surface. Marking ride_type alone does nothing: without
--      this, a driver-posted ride is a completely ordinary `rides` row,
--      visible and bookable by any other passenger through the existing
--      search flow the instant it's posted, defeating the entire point of
--      "private." The hold is time-boxed (not permanent) so an abandoned
--      private request doesn't strand the driver's seats forever.
--
-- Also folds in two adjacent fixes surfaced while designing this (both
-- directly relevant to safely shipping seats > 1 through the booking flow,
-- which this feature is the first thing to realistically exercise):
--   - create_ride_offer_with_payment() only checked seats_available < 1,
--     not < p_seats_requested — a latent overbooking bug.
--   - book_ride_now is dead code (zero call sites in either app) but still
--     GRANTed to authenticated, is SECURITY DEFINER (bypasses RLS), and
--     creates a trip with no Stripe/payment step at all — a real bypass of
--     both payment and the new reservation once rides are worth protecting.

-- ============================================================================
-- PART 1: ride_requests.ride_type
-- ============================================================================

ALTER TABLE ride_requests ADD COLUMN ride_type TEXT NOT NULL DEFAULT 'shared'
  CHECK (ride_type IN ('shared', 'private'));

-- ============================================================================
-- PART 2: rides — reservation columns
-- ============================================================================

ALTER TABLE rides ADD COLUMN reserved_for_request_id UUID REFERENCES ride_requests(id) ON DELETE SET NULL;
ALTER TABLE rides ADD COLUMN reserved_until TIMESTAMP;

-- Tighten the public SELECT policy: a reserved-and-not-yet-expired ride is
-- invisible to search/browse for everyone except the reserving passenger and
-- the owning driver. This is the discovery-layer guard; the actual booking-
-- layer guard is the reservation check added to create-payment-intent
-- (service_role bypasses RLS, so this alone would not be sufficient).
DROP POLICY "Anyone can view available active rides" ON rides;

CREATE POLICY "Anyone can view available active rides" ON rides
  FOR SELECT USING (
    status = 'active' AND seats_available > 0
    AND (
      reserved_for_request_id IS NULL
      OR reserved_until < CURRENT_TIMESTAMP
      OR EXISTS (
        SELECT 1 FROM ride_requests rr
        WHERE rr.id = rides.reserved_for_request_id AND rr.passenger_id = auth.uid()
      )
      OR EXISTS (
        SELECT 1 FROM drivers d WHERE d.id = rides.driver_id AND d.user_id = auth.uid()
      )
    )
  );

-- ============================================================================
-- PART 3: fulfill_ride_request — set the hold when ride_type = 'private'
-- ============================================================================

CREATE OR REPLACE FUNCTION public.fulfill_ride_request(p_request_id UUID, p_ride_id UUID)
RETURNS ride_requests
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_request ride_requests%ROWTYPE;
BEGIN
  SELECT * INTO v_request FROM ride_requests WHERE id = p_request_id AND status = 'open' FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request not open or not found' USING ERRCODE = 'P0002';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM rides r JOIN drivers d ON d.id = r.driver_id
    WHERE r.id = p_ride_id AND d.user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Not authorized to fulfill with this ride' USING ERRCODE = '42501';
  END IF;

  UPDATE ride_requests SET status = 'fulfilled', fulfilled_by_ride_id = p_ride_id, updated_at = now()
    WHERE id = p_request_id RETURNING * INTO v_request;

  IF v_request.ride_type = 'private' THEN
    UPDATE rides
      SET reserved_for_request_id = p_request_id,
          reserved_until = CURRENT_TIMESTAMP + INTERVAL '2 hours',
          updated_at = CURRENT_TIMESTAMP
      WHERE id = p_ride_id;
  END IF;

  RETURN v_request;
END;
$$;

-- Grants unchanged from 20240728000001 — CREATE OR REPLACE preserves the
-- existing REVOKE/GRANT state, but restated here for clarity/idempotency.
REVOKE ALL ON FUNCTION public.fulfill_ride_request(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fulfill_ride_request(UUID, UUID) TO authenticated;

-- ============================================================================
-- PART 4: create_ride_offer_with_payment — fix seats_available undercount
--
-- Live signature is the 11-arg version from 20240722000001_promo_redemption.sql
-- (confirmed: confirm-ride-offer/index.ts invokes it with 11 named args,
-- matching this signature exactly; the 8-arg original was DROP'd, not
-- shadowed, so there is only one overload to patch). Previously checked
-- `seats_available < 1` instead of `< p_seats_requested` — harmless while
-- every real call site passed seats=1, but this is the first feature to
-- realistically drive seats > 1 through this exact path (a private-ride
-- fulfillment paying for the whole car), so fixing it now rather than
-- discovering it as a live overbooking bug.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.create_ride_offer_with_payment(
  p_ride_id UUID,
  p_passenger_user_id UUID,
  p_driver_id UUID,
  p_offered_price DECIMAL,
  p_seats_requested INTEGER,
  p_message TEXT,
  p_stripe_payment_intent_id TEXT,
  p_amount DECIMAL,
  p_promo_code TEXT DEFAULT NULL,
  p_promotion_id UUID DEFAULT NULL,
  p_discount_amount DECIMAL DEFAULT NULL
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
  IF v_ride.seats_available < p_seats_requested THEN
    RAISE EXCEPTION 'This ride does not have enough seats available' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO ride_offers (ride_id, passenger_id, driver_id, offered_price, seats_requested, message, status, promo_code)
  VALUES (p_ride_id, p_passenger_user_id, p_driver_id, p_offered_price, p_seats_requested, p_message, 'pending', p_promo_code)
  RETURNING * INTO v_offer;

  INSERT INTO payments (ride_offer_id, passenger_id, stripe_payment_intent_id, amount, status, discount_amount)
  VALUES (v_offer.id, p_passenger_user_id, p_stripe_payment_intent_id, p_amount, 'requires_capture', p_discount_amount);

  IF p_promotion_id IS NOT NULL THEN
    INSERT INTO promotion_redemptions (promotion_id, user_id, ride_offer_id, discount_amount)
    VALUES (p_promotion_id, p_passenger_user_id, v_offer.id, COALESCE(p_discount_amount, 0))
    ON CONFLICT (promotion_id, user_id) DO NOTHING;

    IF FOUND THEN
      UPDATE promotions SET usage_count = usage_count + 1 WHERE id = p_promotion_id;
    END IF;
  END IF;

  RETURN v_offer;
END;
$$;

REVOKE ALL ON FUNCTION public.create_ride_offer_with_payment(UUID, UUID, UUID, DECIMAL, INTEGER, TEXT, TEXT, DECIMAL, TEXT, UUID, DECIMAL) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.create_ride_offer_with_payment(UUID, UUID, UUID, DECIMAL, INTEGER, TEXT, TEXT, DECIMAL, TEXT, UUID, DECIMAL) TO service_role;

-- ============================================================================
-- PART 5: book_ride_now — revoke unused, Stripe-bypassing RPC
--
-- Zero call sites in apps/passenger or apps/driver (superseded entirely by
-- the ride_offers + Stripe authorize/capture flow). Left GRANTed to
-- authenticated, it lets any passenger create a trip and decrement seats
-- with no payment step at all, and — being SECURITY DEFINER — it bypasses
-- RLS including the reserved_for_request_id guard just added above. Revoking
-- (not dropping, matching this project's convention of retiring functions in
-- place) closes a real hole this feature would otherwise make more valuable
-- to exploit.
-- ============================================================================

REVOKE EXECUTE ON FUNCTION public.book_ride_now(UUID, INTEGER) FROM authenticated;
