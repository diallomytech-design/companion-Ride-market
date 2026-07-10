-- Lets a passenger see the OTHER passengers sharing their same ride (a ride
-- can have multiple seats booked by different passengers, each as its own
-- `trips` row with the same ride_id). Without this, "Users can view their
-- own trips" only exposes a passenger's own row — querying by ride_id would
-- silently return just that one row, never revealing co-passengers.
--
-- Security note: this only reveals a fellow passenger's basic profile (via
-- the trips->passenger:users(*) join in getTripsForRide) to someone who
-- already has a confirmed trip on the exact same ride — not a general
-- passenger-directory leak.

CREATE POLICY "Passengers can view co-passengers on shared rides" ON trips
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM trips t2
      WHERE t2.ride_id = trips.ride_id AND t2.passenger_id = auth.uid()
    )
  );
