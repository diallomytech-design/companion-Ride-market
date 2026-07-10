-- Follow-up to 20240714000001_cancellation_policy.sql: drivers.cancellation_rate
-- previously counted ANY cancelled trip against the driver, including trips
-- the *passenger* cancelled (which is not the driver's fault at all). Track
-- who actually initiated each cancellation, and only count driver-initiated
-- ones toward the rate.

ALTER TABLE trips ADD COLUMN cancelled_by TEXT CHECK (cancelled_by IN ('passenger', 'driver'));

CREATE OR REPLACE FUNCTION public.cancel_trip_as(p_trip_id UUID, p_actor_user_id UUID)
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

  UPDATE trips
  SET status = 'cancelled',
      cancelled_by = CASE WHEN v_is_driver THEN 'driver' ELSE 'passenger' END,
      updated_at = CURRENT_TIMESTAMP
  WHERE id = p_trip_id
  RETURNING * INTO v_trip;

  IF v_seats_requested IS NOT NULL THEN
    UPDATE rides SET seats_available = seats_available + v_seats_requested, updated_at = CURRENT_TIMESTAMP
    WHERE id = v_trip.ride_id;
  END IF;

  IF v_is_driver THEN
    UPDATE drivers SET cancellation_rate = (
      SELECT ROUND(100.0 * COUNT(*) FILTER (WHERE status = 'cancelled' AND cancelled_by = 'driver') / GREATEST(COUNT(*), 1), 2)
      FROM trips WHERE driver_id = v_trip.driver_id
    )
    WHERE id = v_trip.driver_id;
  END IF;

  RETURN v_trip;
END;
$$;

CREATE OR REPLACE FUNCTION public.cancel_ride_as(p_ride_id UUID, p_driver_user_id UUID)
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
    UPDATE trips SET status = 'cancelled', cancelled_by = 'driver', updated_at = CURRENT_TIMESTAMP WHERE id = ANY(v_trip_ids);

    UPDATE drivers SET cancellation_rate = (
      SELECT ROUND(100.0 * COUNT(*) FILTER (WHERE status = 'cancelled' AND cancelled_by = 'driver') / GREATEST(COUNT(*), 1), 2)
      FROM trips WHERE driver_id = v_ride.driver_id
    )
    WHERE id = v_ride.driver_id;

    RETURN QUERY SELECT * FROM trips WHERE id = ANY(v_trip_ids);
  END IF;
  RETURN;
END;
$$;
