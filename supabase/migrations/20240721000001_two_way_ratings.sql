-- Two-way ratings. Passengers already rate drivers today (rateTrip writes
-- trips.rating/review directly) but that never touched driver_reviews -
-- despite the admin Reviews page already querying it. This fixes both
-- directions: passenger-rates-driver now also inserts into driver_reviews
-- (and recomputes drivers.rating), and adds the missing driver-rates-
-- passenger direction (new trips.passenger_rating/review columns +
-- passenger_reviews insert).

ALTER TABLE trips ADD COLUMN passenger_rating INTEGER CHECK (passenger_rating BETWEEN 1 AND 5);
ALTER TABLE trips ADD COLUMN passenger_review TEXT;

-- SECURITY DEFINER, auth.uid()-scoped, client-callable directly - same
-- category as hide_trip_for_self (a simple self-service action with no
-- Stripe/secrets involved, so no Edge Function wrapper needed).
CREATE FUNCTION public.rate_driver_as_passenger(p_trip_id UUID, p_rating INTEGER, p_review TEXT)
RETURNS trips
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_trip trips%ROWTYPE;
BEGIN
  IF p_rating < 1 OR p_rating > 5 THEN
    RAISE EXCEPTION 'Rating must be between 1 and 5' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_trip FROM trips WHERE id = p_trip_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Trip not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_trip.passenger_id <> auth.uid() THEN
    RAISE EXCEPTION 'Not authorized to rate this trip' USING ERRCODE = '42501';
  END IF;
  IF v_trip.status <> 'completed' THEN
    RAISE EXCEPTION 'Only completed trips can be rated' USING ERRCODE = '22023';
  END IF;
  IF v_trip.rating IS NOT NULL THEN
    RAISE EXCEPTION 'This trip has already been rated' USING ERRCODE = '22023';
  END IF;

  UPDATE trips SET rating = p_rating, review = p_review WHERE id = p_trip_id
    RETURNING * INTO v_trip;

  INSERT INTO driver_reviews (driver_id, passenger_id, trip_id, rating, text)
  VALUES (v_trip.driver_id, auth.uid(), p_trip_id, p_rating, p_review);

  UPDATE drivers SET rating = (
    SELECT ROUND(AVG(rating)::NUMERIC, 1) FROM driver_reviews
    WHERE driver_id = v_trip.driver_id AND status = 'active'
  )
  WHERE id = v_trip.driver_id;

  RETURN v_trip;
END;
$$;

REVOKE ALL ON FUNCTION public.rate_driver_as_passenger(UUID, INTEGER, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rate_driver_as_passenger(UUID, INTEGER, TEXT) TO authenticated;

CREATE FUNCTION public.rate_passenger_as_driver(p_trip_id UUID, p_rating INTEGER, p_review TEXT)
RETURNS trips
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_trip trips%ROWTYPE;
BEGIN
  IF p_rating < 1 OR p_rating > 5 THEN
    RAISE EXCEPTION 'Rating must be between 1 and 5' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_trip FROM trips WHERE id = p_trip_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Trip not found' USING ERRCODE = 'P0002';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM drivers d WHERE d.id = v_trip.driver_id AND d.user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Not authorized to rate this trip' USING ERRCODE = '42501';
  END IF;
  IF v_trip.status <> 'completed' THEN
    RAISE EXCEPTION 'Only completed trips can be rated' USING ERRCODE = '22023';
  END IF;
  IF v_trip.passenger_rating IS NOT NULL THEN
    RAISE EXCEPTION 'This trip has already been rated' USING ERRCODE = '22023';
  END IF;

  UPDATE trips SET passenger_rating = p_rating, passenger_review = p_review WHERE id = p_trip_id
    RETURNING * INTO v_trip;

  INSERT INTO passenger_reviews (driver_id, passenger_id, trip_id, rating, text)
  VALUES (v_trip.driver_id, v_trip.passenger_id, p_trip_id, p_rating, p_review);

  RETURN v_trip;
END;
$$;

REVOKE ALL ON FUNCTION public.rate_passenger_as_driver(UUID, INTEGER, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rate_passenger_as_driver(UUID, INTEGER, TEXT) TO authenticated;
