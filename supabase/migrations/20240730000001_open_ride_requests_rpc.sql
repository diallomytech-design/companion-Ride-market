-- getOpenRideRequests() did a direct client-side query embedding
-- `passenger:users(first_name, last_name, avatar_url)` on ride_requests.
-- That embed is silently nulled out by RLS: passenger `users` rows are
-- self-only (see 20240703000001's "Users can view their own profile"
-- policy), and unlike a top-level .single() query, a blocked embedded
-- resource doesn't error - it just comes back null. That's why the
-- driver-side Requests tab never showed the requesting passenger's name or
-- photo.
--
-- This is the exact same bug already fixed once for ride_offers - see
-- 20240713000003_driver_incoming_offers_rpc.sql's identical header comment.
-- Missed applying the same fix when ride_requests was built
-- (20240728000001_ride_requests.sql); fixing it now with the same pattern:
-- a SECURITY DEFINER RPC, gated on the caller being a driver via auth.uid()
-- (not a client-supplied id), mirroring get_driver_incoming_offers().
--
-- Unlike ride_offers (driver-specific via driver_id), ride_requests are
-- broadcast to every driver market-wide - so this isn't scoped to "requests
-- assigned to this driver," just "caller must currently be a driver,"
-- matching the existing "Drivers can view open requests" RLS policy's
-- intent exactly.

CREATE FUNCTION get_open_ride_requests()
RETURNS TABLE (
  id UUID,
  passenger_id UUID,
  from_location TEXT,
  to_location TEXT,
  desired_departure_time TIMESTAMP,
  seats_requested INTEGER,
  max_price_per_seat DECIMAL(10,2),
  status TEXT,
  ride_type TEXT,
  fulfilled_by_ride_id UUID,
  expires_at TIMESTAMP,
  created_at TIMESTAMP,
  updated_at TIMESTAMP,
  passenger_first_name TEXT,
  passenger_last_name TEXT,
  passenger_avatar_url TEXT
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT
    rr.id,
    rr.passenger_id,
    rr.from_location,
    rr.to_location,
    rr.desired_departure_time,
    rr.seats_requested,
    rr.max_price_per_seat,
    rr.status,
    rr.ride_type,
    rr.fulfilled_by_ride_id,
    rr.expires_at,
    rr.created_at,
    rr.updated_at,
    p.first_name,
    p.last_name,
    p.avatar_url
  FROM ride_requests rr
  JOIN users p ON p.id = rr.passenger_id
  WHERE rr.status = 'open'
    AND rr.expires_at > CURRENT_TIMESTAMP
    AND EXISTS (SELECT 1 FROM drivers WHERE user_id = auth.uid())
  ORDER BY rr.created_at DESC;
$$;

-- REVOKE from PUBLIC alone is not enough on this project - schema-level
-- default privileges separately grant EXECUTE on new public-schema
-- functions directly to anon/authenticated/service_role at creation time
-- (confirmed the hard way in 20240727000001_driver_city_demand_rpc.sql).
REVOKE ALL ON FUNCTION get_open_ride_requests() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION get_open_ride_requests() TO authenticated;
