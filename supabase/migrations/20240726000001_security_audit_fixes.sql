-- Security audit findings DB-01, DB-02, DB-03. See the audit report for full
-- detail; summarized here per fix.

-- ============================================================================
-- DB-01: is_trip_copassenger(p_ride_id, p_user_id) took an explicit actor-id
-- parameter without verifying it against the real caller, AND was directly
-- callable by any authenticated user (GRANT EXECUTE ... TO authenticated) —
-- the only function in the codebase combining both, making it a
-- relationship-disclosure oracle: any authenticated user could pass an
-- arbitrary ride_id + a guessed/known user id and learn whether that person
-- was on that ride. Fixed by dropping the p_user_id parameter and reading
-- auth.uid() internally instead — the only caller (the policy below) always
-- passed auth.uid() anyway, so this is a same-behavior fix that just removes
-- the ability to query about someone else.
-- ============================================================================

DROP POLICY IF EXISTS "Passengers can view co-passengers on shared rides" ON trips;
DROP FUNCTION IF EXISTS is_trip_copassenger(UUID, UUID);

CREATE FUNCTION is_trip_copassenger(p_ride_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM trips t2
    WHERE t2.ride_id = p_ride_id AND t2.passenger_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION is_trip_copassenger(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION is_trip_copassenger(UUID) TO authenticated;

CREATE POLICY "Passengers can view co-passengers on shared rides" ON trips
  FOR SELECT USING (
    is_trip_copassenger(trips.ride_id)
  );

-- ============================================================================
-- DB-02: unlike drivers/trips/driver_documents (which all explicitly
-- restrict which columns a user can write), `users` had no column-level
-- write restriction — a user could directly overwrite stripe_customer_id,
-- deleted_at, or email via a raw update, bypassing the flows meant to manage
-- them (Stripe customer linkage, account-deletion anonymization). Restricted
-- to the columns real profile-edit flows actually touch today: first/last
-- name, phone (apps/driver's EditProfileScreen and apps/passenger's
-- ProfileEditScreen both legitimately update this with no separate
-- verification step, matching existing behavior), avatar_url and
-- expo_push_token (updated by the profile-picture and push-token flows), and
-- bio.
-- ============================================================================

REVOKE UPDATE ON users FROM authenticated;
GRANT UPDATE (first_name, last_name, phone, avatar_url, bio, expo_push_token) ON users TO authenticated;

-- ============================================================================
-- DB-03: passenger_reviews had no `TO authenticated` clause, so it was
-- readable by the anon role — no account needed to scrape passenger-linked
-- review text. Unlike driver_reviews (intentionally public marketplace trust
-- signal), passengers never opted into public review exposure. Restricted to
-- authenticated users.
-- ============================================================================

DROP POLICY IF EXISTS "Anyone can view passenger reviews" ON passenger_reviews;
CREATE POLICY "Authenticated users can view passenger reviews" ON passenger_reviews
  FOR SELECT TO authenticated USING (true);
