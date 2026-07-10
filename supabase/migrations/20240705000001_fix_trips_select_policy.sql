-- Fix a critical bug from the original schema: the SELECT policy on `trips`
-- compared auth.uid() directly against trips.driver_id, but trips.driver_id
-- references drivers.id (the drivers table's own primary key) — not
-- users.id/auth.uid(). A driver's auth.uid() can never equal a drivers.id
-- value, so this policy silently returned zero rows for every driver-side
-- trip query (getDriverTrips, getTripsForRide), even though the driver-side
-- UPDATE policy (added in 20240703000002_offers_and_security.sql) already
-- uses the correct EXISTS-against-drivers pattern.

DROP POLICY IF EXISTS "Users can view their own trips" ON trips;

CREATE POLICY "Users can view their own trips" ON trips
  FOR SELECT USING (
    auth.uid() = passenger_id
    OR EXISTS (SELECT 1 FROM drivers d WHERE d.id = trips.driver_id AND d.user_id = auth.uid())
  );
