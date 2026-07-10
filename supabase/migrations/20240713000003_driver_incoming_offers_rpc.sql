-- getDriverIncomingOffers() did a direct client-side query embedding
-- `passenger:users(*)` on ride_offers. That embed is silently nulled out by
-- RLS: passenger `users` rows are self-only (see 20240703000001's "Users
-- can view their own profile" policy), and unlike a top-level .single()
-- query, a blocked embedded resource doesn't error - it just comes back
-- null. That's why the driver's Home/Incoming-Offers screens never showed
-- the requesting passenger's name or photo.
--
-- Fix: a SECURITY DEFINER RPC scoped to the calling driver (via auth.uid(),
-- not a client-supplied id), mirroring get_conversation_summaries() and
-- get_trip_participant_profile().

CREATE FUNCTION get_driver_incoming_offers()
RETURNS TABLE (
  id UUID,
  seats_requested INTEGER,
  offered_price DECIMAL(10,2),
  message TEXT,
  expires_at TIMESTAMP,
  ride_from_location TEXT,
  ride_to_location TEXT,
  ride_departure_time TIMESTAMP,
  ride_price_per_seat DECIMAL(10,2),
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
    o.id,
    o.seats_requested,
    o.offered_price,
    o.message,
    o.expires_at,
    r.from_location,
    r.to_location,
    r.departure_time,
    r.price_per_seat,
    p.first_name,
    p.last_name,
    p.avatar_url
  FROM ride_offers o
  JOIN drivers d ON d.id = o.driver_id
  JOIN rides r ON r.id = o.ride_id
  JOIN users p ON p.id = o.passenger_id
  WHERE d.user_id = auth.uid()
    AND o.status = 'pending'
  ORDER BY o.created_at DESC;
$$;

REVOKE ALL ON FUNCTION get_driver_incoming_offers() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_driver_incoming_offers() TO authenticated;
