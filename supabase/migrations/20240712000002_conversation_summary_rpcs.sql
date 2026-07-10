-- Conversation-list aggregation moved server-side. Previously both the mobile
-- apps (getConversations) and the admin panel (api/messages) pulled every
-- message a user ever sent/received and deduped to "last message per trip" in
-- JS. These RPCs do the same DISTINCT ON aggregation in Postgres instead.

-- ============================================================================
-- get_conversation_summaries — used by the driver/passenger apps.
--
-- SECURITY DEFINER is required because it joins `trips`, which has a known,
-- unfixable RLS bug for driver-side reads (see packages/shared/src/supabase/
-- trips.ts comment: "must be owner of relation trips" errors even via
-- ALTER TABLE ... OWNER TO — this is why get-trips-for-ride exists as a
-- service-role Edge Function). Since this bypasses RLS, auth.uid() is used
-- internally as the actual authorization boundary — the function takes no
-- caller-supplied user id, so there is no way to pass another user's id and
-- read their conversations.
-- ============================================================================

CREATE OR REPLACE FUNCTION get_conversation_summaries()
RETURNS TABLE (
  trip_id UUID,
  from_location TEXT,
  to_location TEXT,
  trip_status TEXT,
  last_message_body TEXT,
  last_message_created_at TIMESTAMPTZ,
  last_message_sender_id UUID,
  other_first_name TEXT,
  other_last_name TEXT,
  other_avatar_url TEXT
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT DISTINCT ON (m.trip_id)
    m.trip_id,
    t.from_location,
    t.to_location,
    t.status,
    m.body,
    m.created_at,
    m.sender_id,
    other_user.first_name,
    other_user.last_name,
    other_user.avatar_url
  FROM messages m
  JOIN trips t ON t.id = m.trip_id
  JOIN users other_user
    ON other_user.id = (CASE WHEN m.passenger_id = auth.uid() THEN m.driver_user_id ELSE m.passenger_id END)
  WHERE m.passenger_id = auth.uid() OR m.driver_user_id = auth.uid()
  ORDER BY m.trip_id, m.created_at DESC;
$$;

REVOKE ALL ON FUNCTION get_conversation_summaries() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_conversation_summaries() TO authenticated;

-- ============================================================================
-- admin_conversation_summaries — used by the admin panel's service-role API
-- route only. No auth.uid() filtering (admins can see all conversations for
-- moderation), so EXECUTE is intentionally restricted to service_role and
-- must never be granted to authenticated/anon.
-- ============================================================================

CREATE OR REPLACE FUNCTION admin_conversation_summaries()
RETURNS TABLE (
  trip_id UUID,
  from_location TEXT,
  to_location TEXT,
  passenger_first_name TEXT,
  passenger_last_name TEXT,
  driver_first_name TEXT,
  driver_last_name TEXT,
  message_count BIGINT,
  last_message_body TEXT,
  last_message_created_at TIMESTAMPTZ
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT
    m.trip_id,
    t.from_location,
    t.to_location,
    p.first_name AS passenger_first_name,
    p.last_name AS passenger_last_name,
    d.first_name AS driver_first_name,
    d.last_name AS driver_last_name,
    count(*) AS message_count,
    (array_agg(m.body ORDER BY m.created_at DESC))[1] AS last_message_body,
    max(m.created_at) AS last_message_created_at
  FROM messages m
  JOIN trips t ON t.id = m.trip_id
  JOIN users p ON p.id = m.passenger_id
  JOIN users d ON d.id = m.driver_user_id
  GROUP BY m.trip_id, t.from_location, t.to_location, p.first_name, p.last_name, d.first_name, d.last_name
  ORDER BY max(m.created_at) DESC;
$$;

REVOKE ALL ON FUNCTION admin_conversation_summaries() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION admin_conversation_summaries() TO service_role;
