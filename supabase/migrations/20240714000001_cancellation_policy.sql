-- Cancellation policy (driver + passenger), researched against Uber/Lyft/
-- BlaBlaCar. Repurposes the previously dead-config free-cancellation window
-- from "minutes since booking" to "hours before departure" (BlaBlaCar-style),
-- matching Companion's advance-booked, departure_time-based ride model.
--
-- Tiers (passenger cancelling a confirmed trip):
--   1. More than free_cancellation_window_hours before departure -> full refund
--   2. Inside that window but before departure -> refund (final_price - cancellation_fee)
--   3. At/after departure -> no refund (no-show)
-- Driver cancelling a confirmed trip or an entire posted ride: always full
-- refund to the passenger(s), never a fee - matches all three reference
-- companies. Tracked instead via drivers.cancellation_rate (column already
-- existed, never written to until now).

ALTER TABLE platform_settings RENAME COLUMN free_cancellation_window_min TO free_cancellation_window_hours;
ALTER TABLE platform_settings ALTER COLUMN free_cancellation_window_hours SET DEFAULT 24;
UPDATE platform_settings SET free_cancellation_window_hours = 24 WHERE free_cancellation_window_hours = 5;

-- Records how much was actually refunded on a cancellation (may be less than
-- `amount` under the late-fee tier, or 0 under no-show) - without this,
-- `status = 'canceled'` alone can't distinguish a full refund from a
-- forfeited fare.
ALTER TABLE payments ADD COLUMN refunded_amount DECIMAL(10,2);

-- Exposes just the two cancellation-policy numbers to any authenticated
-- user (not the rest of platform_settings, which stays admin-only) so the
-- client can show an accurate warning before confirming a cancellation.
CREATE FUNCTION get_cancellation_policy()
RETURNS TABLE (
  free_cancellation_window_hours INTEGER,
  cancellation_fee DECIMAL(10,2)
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT free_cancellation_window_hours, cancellation_fee FROM platform_settings WHERE id = 1;
$$;

REVOKE ALL ON FUNCTION get_cancellation_policy() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_cancellation_policy() TO authenticated;

-- Same pattern as accept_ride_offer_as/cancel_ride_offer_as: takes the
-- caller's identity as an explicit parameter (called only from the
-- cancel-trip Edge Function's service_role client, which has already
-- verified the real caller from their JWT). Determines passenger vs driver
-- internally, frees the booked seat back onto the ride (mirroring
-- revert_offer_payment_failure), and - only when the driver is the one
-- cancelling - recomputes their cancellation_rate.
CREATE FUNCTION public.cancel_trip_as(p_trip_id UUID, p_actor_user_id UUID)
RETURNS trips
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_trip trips%ROWTYPE;
  v_seats_requested INTEGER;
  v_is_driver BOOLEAN;
BEGIN
  SELECT * INTO v_trip FROM trips WHERE id = p_trip_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Trip not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_trip.status IN ('cancelled', 'completed') THEN
    RAISE EXCEPTION 'Trip is already %', v_trip.status USING ERRCODE = 'P0001';
  END IF;

  v_is_driver := EXISTS (SELECT 1 FROM drivers d WHERE d.id = v_trip.driver_id AND d.user_id = p_actor_user_id);
  IF NOT v_is_driver AND v_trip.passenger_id <> p_actor_user_id THEN
    RAISE EXCEPTION 'Not authorized to cancel this trip' USING ERRCODE = '42501';
  END IF;

  SELECT seats_requested INTO v_seats_requested FROM ride_offers WHERE trip_id = p_trip_id LIMIT 1;

  UPDATE trips SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = p_trip_id
    RETURNING * INTO v_trip;

  IF v_seats_requested IS NOT NULL THEN
    UPDATE rides SET seats_available = seats_available + v_seats_requested, updated_at = CURRENT_TIMESTAMP
    WHERE id = v_trip.ride_id;
  END IF;

  IF v_is_driver THEN
    UPDATE drivers SET cancellation_rate = (
      SELECT ROUND(100.0 * COUNT(*) FILTER (WHERE status = 'cancelled') / GREATEST(COUNT(*), 1), 2)
      FROM trips WHERE driver_id = v_trip.driver_id
    )
    WHERE id = v_trip.driver_id;
  END IF;

  RETURN v_trip;
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_trip_as(UUID, UUID) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.cancel_trip_as(UUID, UUID) TO service_role;

-- Whole-ride cancellation (driver only): cascades to every non-terminal
-- trip on the ride in one transaction, and returns just the trips that were
-- actually transitioned by this call (so the calling Edge Function knows
-- exactly which passengers still need a Stripe refund/notification, not
-- ones already cancelled/completed earlier).
CREATE FUNCTION public.cancel_ride_as(p_ride_id UUID, p_driver_user_id UUID)
RETURNS SETOF trips
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_ride rides%ROWTYPE;
  v_trip_ids UUID[];
BEGIN
  SELECT * INTO v_ride FROM rides WHERE id = p_ride_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ride not found' USING ERRCODE = 'P0002';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM drivers d WHERE d.id = v_ride.driver_id AND d.user_id = p_driver_user_id) THEN
    RAISE EXCEPTION 'Not authorized to cancel this ride' USING ERRCODE = '42501';
  END IF;
  IF v_ride.status = 'cancelled' THEN
    RAISE EXCEPTION 'Ride is already cancelled' USING ERRCODE = 'P0001';
  END IF;

  SELECT array_agg(id) INTO v_trip_ids FROM trips WHERE ride_id = p_ride_id AND status IN ('confirmed', 'ongoing');

  UPDATE rides SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = p_ride_id;

  IF v_trip_ids IS NOT NULL THEN
    UPDATE trips SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = ANY(v_trip_ids);

    UPDATE drivers SET cancellation_rate = (
      SELECT ROUND(100.0 * COUNT(*) FILTER (WHERE status = 'cancelled') / GREATEST(COUNT(*), 1), 2)
      FROM trips WHERE driver_id = v_ride.driver_id
    )
    WHERE id = v_ride.driver_id;

    RETURN QUERY SELECT * FROM trips WHERE id = ANY(v_trip_ids);
  END IF;
  RETURN;
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_ride_as(UUID, UUID) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.cancel_ride_as(UUID, UUID) TO service_role;
