-- Fixes 42P17 "infinite recursion detected in policy for relation trips".
--
-- The co-passenger policy from 20240705000002 checks membership by
-- subquerying `trips` from within a policy ON `trips`:
--   EXISTS (SELECT 1 FROM trips t2 WHERE t2.ride_id = trips.ride_id AND ...)
-- Postgres has to apply `trips`' own RLS to that inner subquery too, which
-- means evaluating the same policy again for the same row, forever. Any
-- policy that subqueries its own table like this will recurse the same way,
-- regardless of the exact predicate.
--
-- Fix: move the check into a SECURITY DEFINER function. `trips` is owned by
-- the role that runs migrations (confirmed by 20240705000001/000002 having
-- applied successfully), and table owners are exempt from their own table's
-- RLS by default — so a SECURITY DEFINER function (which executes as its
-- owner) queries `trips` with RLS bypassed entirely for that one lookup,
-- instead of re-triggering the policy.

CREATE OR REPLACE FUNCTION is_trip_copassenger(p_ride_id UUID, p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM trips t2
    WHERE t2.ride_id = p_ride_id AND t2.passenger_id = p_user_id
  );
$$;

REVOKE ALL ON FUNCTION is_trip_copassenger(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION is_trip_copassenger(UUID, UUID) TO authenticated;

DROP POLICY IF EXISTS "Passengers can view co-passengers on shared rides" ON trips;

CREATE POLICY "Passengers can view co-passengers on shared rides" ON trips
  FOR SELECT USING (
    is_trip_copassenger(trips.ride_id, auth.uid())
  );
