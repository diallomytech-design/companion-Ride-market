-- Chat/Conversation screens only ever received the other participant's
-- name/avatar as a one-time navigation param snapshot from this RPC, with
-- no id to re-fetch or subscribe to live changes by. That meant if the
-- other participant changed their profile photo while a chat was already
-- open, it stayed stale until the thread was closed and reopened. Add
-- other_user_id so the client can refresh/subscribe to that user's row.

DROP FUNCTION IF EXISTS get_conversation_summaries();

CREATE FUNCTION get_conversation_summaries()
RETURNS TABLE (
  trip_id UUID,
  from_location TEXT,
  to_location TEXT,
  trip_status TEXT,
  last_message_body TEXT,
  last_message_created_at TIMESTAMPTZ,
  last_message_sender_id UUID,
  other_user_id UUID,
  other_first_name TEXT,
  other_last_name TEXT,
  other_avatar_url TEXT,
  unread_count BIGINT
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT
    latest.trip_id,
    t.from_location,
    t.to_location,
    t.status,
    latest.body,
    latest.created_at,
    latest.sender_id,
    other_user.id,
    other_user.first_name,
    other_user.last_name,
    other_user.avatar_url,
    COALESCE(unread.cnt, 0) AS unread_count
  FROM (
    SELECT DISTINCT ON (m.trip_id) m.trip_id, m.body, m.created_at, m.sender_id, m.passenger_id, m.driver_user_id
    FROM messages m
    WHERE m.passenger_id = auth.uid() OR m.driver_user_id = auth.uid()
    ORDER BY m.trip_id, m.created_at DESC
  ) latest
  JOIN trips t ON t.id = latest.trip_id
  JOIN users other_user
    ON other_user.id = (CASE WHEN latest.passenger_id = auth.uid() THEN latest.driver_user_id ELSE latest.passenger_id END)
  LEFT JOIN (
    SELECT trip_id, count(*) AS cnt
    FROM messages
    WHERE (passenger_id = auth.uid() OR driver_user_id = auth.uid())
      AND sender_id != auth.uid()
      AND read_at IS NULL
    GROUP BY trip_id
  ) unread ON unread.trip_id = latest.trip_id;
$$;

REVOKE ALL ON FUNCTION get_conversation_summaries() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_conversation_summaries() TO authenticated;
