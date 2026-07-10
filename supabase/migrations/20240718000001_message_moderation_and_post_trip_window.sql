-- Admin message moderation: soft-delete only (never a hard delete), so the
-- original content is preserved for dispute/audit purposes while the
-- passenger/driver see a "removed by admin" placeholder instead - see
-- packages/shared/src/supabase/messages.ts's getMessages() for the redaction.
ALTER TABLE messages ADD COLUMN deleted_at TIMESTAMPTZ;

-- Post-trip messaging window: cancelled trips close messaging immediately,
-- completed trips get a 24h grace window for practical follow-ups ("left my
-- phone in your car") before locking - enforced in
-- supabase/functions/send-message/index.ts, which needs to know exactly
-- when a trip became 'completed'. Stamped via trigger (not just relying on
-- updated_at, which changes for unrelated reasons too) so it's correct
-- regardless of which code path flips the status.
ALTER TABLE trips ADD COLUMN completed_at TIMESTAMPTZ;

CREATE OR REPLACE FUNCTION public.stamp_trip_completed_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status = 'completed' AND OLD.status IS DISTINCT FROM 'completed' THEN
    NEW.completed_at := now();
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trips_stamp_completed_at
  BEFORE UPDATE ON trips FOR EACH ROW
  EXECUTE FUNCTION public.stamp_trip_completed_at();
