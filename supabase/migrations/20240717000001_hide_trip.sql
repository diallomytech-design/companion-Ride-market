-- Lets either party remove a past trip from their own trip list without
-- affecting the other party's view, admin reporting, or the underlying
-- payment/rating history - a soft "hide," not a destructive delete, since
-- a single trips row is shared between one passenger and one driver.

ALTER TABLE trips ADD COLUMN hidden_by_passenger_at TIMESTAMPTZ;
ALTER TABLE trips ADD COLUMN hidden_by_driver_at TIMESTAMPTZ;

-- Unlike the cancel RPCs (cancel_trip_as/cancel_ride_as), which take an
-- explicit actor id because they're only ever called from a service-role
-- Edge Function, this one reads auth.uid() directly and is callable
-- straight from the client - matches get_conversation_summaries()/
-- get_trip_participant_profile(), simple self-service actions that don't
-- touch Stripe or any secret.
CREATE FUNCTION public.hide_trip_for_self(p_trip_id UUID)
RETURNS trips
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_trip trips%ROWTYPE;
  v_is_driver BOOLEAN;
BEGIN
  SELECT * INTO v_trip FROM trips WHERE id = p_trip_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Trip not found' USING ERRCODE = 'P0002';
  END IF;

  v_is_driver := EXISTS (SELECT 1 FROM drivers d WHERE d.id = v_trip.driver_id AND d.user_id = auth.uid());
  IF NOT v_is_driver AND v_trip.passenger_id <> auth.uid() THEN
    RAISE EXCEPTION 'Not authorized to remove this trip' USING ERRCODE = '42501';
  END IF;

  IF v_trip.status NOT IN ('completed', 'cancelled') THEN
    RAISE EXCEPTION 'Only past trips can be removed from your list' USING ERRCODE = '22023';
  END IF;

  IF v_is_driver THEN
    UPDATE trips SET hidden_by_driver_at = now() WHERE id = p_trip_id RETURNING * INTO v_trip;
  ELSE
    UPDATE trips SET hidden_by_passenger_at = now() WHERE id = p_trip_id RETURNING * INTO v_trip;
  END IF;

  RETURN v_trip;
END;
$$;

REVOKE ALL ON FUNCTION public.hide_trip_for_self(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.hide_trip_for_self(UUID) TO authenticated;
