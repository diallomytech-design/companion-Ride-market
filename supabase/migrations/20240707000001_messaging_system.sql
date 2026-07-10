-- Driver <-> passenger messaging, scoped to a trip.
--
-- Design note on `passenger_id`/`driver_user_id`:
-- The obvious design would be a plain `trip_id` FK plus an RLS policy that
-- looks up `trips` to check whether auth.uid() is the trip's passenger or
-- driver. That does not work on this project: the `trips` SELECT policy
-- (`auth.uid() = passenger_id OR auth.uid() = driver_id`) has a long-standing
-- bug where `driver_id` references `drivers.id`, not `users.id`, so a
-- driver's own trips are invisible to them under RLS. That policy can't be
-- corrected here (this Supabase project's SQL role lacks owner privileges on
-- `trips` - see get-driver-trips/get-trips-for-ride Edge Functions for the
-- full history). Any policy on another table that subqueries into `trips`
-- inherits that same blindness for the driver side, regardless of how the
-- subquery itself is written, because Postgres applies `trips`' own RLS to
-- the subquery first.
--
-- To sidestep this entirely, `messages` denormalizes the two participant
-- user ids directly onto the row at insert time (via the send-message Edge
-- Function, which resolves them from `trips`/`drivers` using the
-- service_role key). RLS on `messages` then never has to touch `trips` at
-- all - it's a flat `auth.uid() = passenger_id OR auth.uid() = driver_user_id`
-- check, which works correctly for both sides and lets Realtime deliver
-- postgres_changes events correctly to both participants.
--
-- INSERT is revoked from `authenticated`/`anon` entirely - only the
-- send-message Edge Function (service_role) can write a row, which is what
-- guarantees passenger_id/driver_user_id are always the real trip
-- participants and never client-spoofable.

CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  passenger_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  driver_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (length(trim(body)) > 0 AND length(body) <= 2000),
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX messages_trip_id_created_at_idx ON messages (trip_id, created_at);
CREATE INDEX messages_passenger_id_idx ON messages (passenger_id);
CREATE INDEX messages_driver_user_id_idx ON messages (driver_user_id);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants can view their trip messages" ON messages
  FOR SELECT USING (auth.uid() = passenger_id OR auth.uid() = driver_user_id);

-- No INSERT policy at all: combined with the REVOKE below, this makes the
-- table entirely un-writable for authenticated/anon. Only service_role
-- (which bypasses RLS and grants) can insert, via send-message.
REVOKE INSERT ON messages FROM authenticated, anon;
REVOKE UPDATE ON messages FROM anon;

-- Recipients can mark a message as read, but only the read_at column, and
-- only on messages they didn't send themselves.
CREATE POLICY "Recipients can mark messages read" ON messages
  FOR UPDATE USING (
    (auth.uid() = passenger_id OR auth.uid() = driver_user_id)
    AND auth.uid() <> sender_id
  )
  WITH CHECK (
    (auth.uid() = passenger_id OR auth.uid() = driver_user_id)
    AND auth.uid() <> sender_id
  );

REVOKE UPDATE ON messages FROM authenticated;
GRANT UPDATE (read_at) ON messages TO authenticated;

ALTER TABLE messages REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE messages;

-- A driver's identity (name/avatar) should be publicly visible the same way
-- the rest of their `drivers` row already is ("Anyone can view driver
-- profiles" USING (true)) - passengers need to see who's picking them up,
-- and now the messaging UI needs to show the driver's name/avatar in a
-- passenger's conversation list. This does not touch `trips` at all (just
-- membership in the already-public `drivers` table), so it isn't subject to
-- the blindness described above. Passenger user rows remain self-only.
CREATE POLICY "Anyone can view a driver's public profile" ON users
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM drivers d WHERE d.user_id = users.id)
  );
