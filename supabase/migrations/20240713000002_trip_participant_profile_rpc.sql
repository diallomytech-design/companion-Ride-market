-- The driver and passenger Chat/Conversation screens refresh the other
-- participant's live name/avatar on focus via a direct `users` SELECT
-- (getUserProfile). That works passenger->driver (drivers have a public
-- RLS policy: "Anyone can view a driver's public profile"), but silently
-- returns 0 rows driver->passenger, since passenger `users` rows are
-- self-only (see 20240703000001_initial_schema.sql's "Users can view their
-- own profile" policy and 20240707000001_messaging_system.sql's comment
-- that "Passenger user rows remain self-only"). That 0-row result
-- (PGRST116) is what surfaced as a console error on the driver side.
--
-- Fix: a SECURITY DEFINER RPC scoped to a specific trip, mirroring
-- get_conversation_summaries() - it only ever returns the OTHER
-- participant's basic profile, and only to the trip's own two participants
-- (verified internally via auth.uid(), not trusted from the caller).

CREATE FUNCTION get_trip_participant_profile(p_trip_id UUID)
RETURNS TABLE (
  id UUID,
  first_name TEXT,
  last_name TEXT,
  avatar_url TEXT
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT other_user.id, other_user.first_name, other_user.last_name, other_user.avatar_url
  FROM trips t
  JOIN drivers d ON d.id = t.driver_id
  JOIN users other_user
    ON other_user.id = (CASE WHEN t.passenger_id = auth.uid() THEN d.user_id ELSE t.passenger_id END)
  WHERE t.id = p_trip_id
    AND (t.passenger_id = auth.uid() OR d.user_id = auth.uid());
$$;

REVOKE ALL ON FUNCTION get_trip_participant_profile(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_trip_participant_profile(UUID) TO authenticated;
