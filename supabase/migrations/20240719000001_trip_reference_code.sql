-- Human-readable, sequential trip reference code (C-000001, C-000002, ...)
-- so support/admins/users can reference a trip without reading out a UUID.
-- No RPC changes needed: accept_ride_offer_as() (the only place a trip is
-- ever created) inserts without specifying this column, so the DEFAULT
-- below generates it automatically on every future trip.

CREATE SEQUENCE trip_reference_seq;

ALTER TABLE trips ADD COLUMN reference_code TEXT UNIQUE;

-- Backfill existing trips in creation order, so the oldest real trip
-- becomes C-000001, etc.
WITH numbered AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY created_at) AS rn FROM trips
)
UPDATE trips SET reference_code = 'C-' || LPAD(numbered.rn::TEXT, 6, '0')
FROM numbered WHERE trips.id = numbered.id;

-- Advance the sequence past the backfilled count so new trips don't collide.
SELECT setval('trip_reference_seq', (SELECT COUNT(*) FROM trips));

ALTER TABLE trips ALTER COLUMN reference_code
  SET DEFAULT ('C-' || LPAD(nextval('trip_reference_seq')::TEXT, 6, '0'));
ALTER TABLE trips ALTER COLUMN reference_code SET NOT NULL;
