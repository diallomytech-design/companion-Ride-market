-- In-trip audio safety recording (Uber-style): records automatically during
-- active trips, but the audio is access-controlled so nobody - rider,
-- driver, or the company - can listen to it under normal circumstances. It
-- only gets unlocked if someone files a safety report, and auto-deletes
-- after a retention window if never needed. v1 is driver-only recording
-- (see PostRideScreen/TripsScreen changes) - this migration's schema
-- supports both roles from the start (uploader_role) so passenger-side
-- recording is a additive fast-follow, not a schema change.
--
-- LEGAL NOTE: Pennsylvania requires all-party consent to record a
-- conversation (18 Pa.C.S. Sec 5703); New York and New Jersey only require
-- one party's consent. trip_recording_consents + trips.recording_consent_required
-- implement a best-effort technical version of that split - this is not
-- legal advice, and the founder must get real counsel before shipping this
-- to real users. See packages/shared/src/domain/tripRecordingConsent.ts for
-- the client-side mirror of the state-determination logic below.

-- ============================================================================
-- PART 1: trip_requires_recording_consent() - pure SQL mirror of the known
-- PA/NY/NJ city list, used once at trip-creation time (PART 5) so a trip's
-- legal basis is fixed at creation and never silently changes if the
-- supported-cities list changes later.
-- ============================================================================

CREATE FUNCTION public.trip_requires_recording_consent(p_from_location TEXT, p_to_location TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_pa_cities TEXT[] := ARRAY['philadelphia, pa', 'pittsburgh, pa', 'allentown, pa', 'erie, pa', 'reading, pa', 'scranton, pa', 'bethlehem, pa', 'lancaster, pa'];
  v_ny_cities TEXT[] := ARRAY['new york city, ny', 'buffalo, ny', 'rochester, ny', 'albany, ny', 'syracuse, ny', 'yonkers, ny', 'new rochelle, ny', 'schenectady, ny'];
  v_nj_cities TEXT[] := ARRAY['newark, nj', 'jersey city, nj', 'paterson, nj', 'elizabeth, nj', 'trenton, nj', 'camden, nj', 'atlantic city, nj', 'new brunswick, nj'];
  v_from TEXT := lower(trim(p_from_location));
  v_to TEXT := lower(trim(p_to_location));
  v_from_known BOOLEAN := v_from = ANY(v_pa_cities) OR v_from = ANY(v_ny_cities) OR v_from = ANY(v_nj_cities);
  v_to_known BOOLEAN := v_to = ANY(v_pa_cities) OR v_to = ANY(v_ny_cities) OR v_to = ANY(v_nj_cities);
BEGIN
  -- Fail closed: if either endpoint can't be confidently matched to a known
  -- city, treat the trip as PA-involved (blocking consent required) rather
  -- than guess. An unnecessary consent prompt is a UX cost; an unrecorded
  -- consent gap on a real PA trip is a materially worse outcome.
  IF NOT v_from_known OR NOT v_to_known THEN
    RETURN TRUE;
  END IF;
  RETURN v_from = ANY(v_pa_cities) OR v_to = ANY(v_pa_cities);
END;
$$;

REVOKE ALL ON FUNCTION public.trip_requires_recording_consent(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.trip_requires_recording_consent(TEXT, TEXT) TO authenticated, service_role;

-- ============================================================================
-- PART 2: trips.recording_consent_required - computed once at trip creation
-- (PART 5), stored so a later change to the city list or parsing logic
-- can't retroactively change a past trip's legal basis.
-- ============================================================================

ALTER TABLE trips ADD COLUMN recording_consent_required BOOLEAN;

-- ============================================================================
-- PART 3: trip_recording_consents - one row per (trip, user). Tracks
-- whether each party has granted/declined recording for that trip.
-- ============================================================================

CREATE TABLE trip_recording_consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('passenger', 'driver')),
  consent_required BOOLEAN NOT NULL,
  consent_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (consent_status IN ('pending', 'granted', 'declined')),
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (trip_id, user_id)
);

CREATE INDEX idx_trip_recording_consents_trip_id ON trip_recording_consents(trip_id);
ALTER TABLE trip_recording_consents ENABLE ROW LEVEL SECURITY;

-- Each party sees only their own consent row directly. "Did the other party
-- respond" is exposed via a SECURITY DEFINER RPC (PART 7) rather than
-- broadening this SELECT policy, so a user can never read who the other
-- party even is from this table alone.
CREATE POLICY "Users can view their own consent row" ON trip_recording_consents
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- Driver check uses the drivers-table EXISTS join, not a direct
-- auth.uid() = trips.driver_id comparison - trips.driver_id is a drivers.id,
-- not a users.id (see 20240705000001_fix_trips_select_policy.sql for the
-- historical bug this exact mistake caused elsewhere in this schema).
CREATE POLICY "Trip participants can create their own consent row" ON trip_recording_consents
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM trips t
      WHERE t.id = trip_id
        AND (
          t.passenger_id = auth.uid()
          OR EXISTS (SELECT 1 FROM drivers d WHERE d.id = t.driver_id AND d.user_id = auth.uid())
        )
    )
  );

CREATE POLICY "Users can update their own consent response" ON trip_recording_consents
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ============================================================================
-- PART 4: trip_recordings - one row per uploaded audio segment (not per
-- trip, so a driver's and a future passenger's segment never race on a
-- shared row). No SELECT/UPDATE/DELETE policy for authenticated at all -
-- this is the whole point of "nobody can listen normally." Only
-- service_role (Edge Functions, admin app) ever reads this table or the
-- underlying storage bytes.
-- ============================================================================

CREATE TABLE trip_recordings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  uploader_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  uploader_role TEXT NOT NULL CHECK (uploader_role IN ('passenger', 'driver')),
  storage_path TEXT NOT NULL,
  duration_seconds INTEGER,
  file_size_bytes BIGINT,
  status TEXT NOT NULL DEFAULT 'stored'
    CHECK (status IN ('stored', 'released_for_review', 'deleted', 'upload_failed')),
  expires_at TIMESTAMPTZ NOT NULL,
  deleted_at TIMESTAMPTZ,
  released_report_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_trip_recordings_trip_id ON trip_recordings(trip_id);
CREATE INDEX idx_trip_recordings_retention ON trip_recordings(expires_at, status)
  WHERE status = 'stored';

ALTER TABLE trip_recordings ENABLE ROW LEVEL SECURITY;
-- Deliberately no policies at all - see header comment above. Metadata rows
-- are written exclusively by finalize-trip-recording (service_role), which
-- re-derives storage_path itself rather than trusting a client-supplied one.

-- ============================================================================
-- PART 5: trip_safety_reports - separate from support_tickets (which has no
-- trip_id and a broader, less sensitive access-control surface). Follows
-- the exact convention support_tickets/promotions already establish in this
-- schema: RLS enabled, zero authenticated/anon policies, admin app owns all
-- access via service-role API routes.
-- ============================================================================

CREATE TABLE trip_safety_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  reported_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  reported_role TEXT NOT NULL CHECK (reported_role IN ('passenger', 'driver')),
  category TEXT NOT NULL DEFAULT 'other'
    CHECK (category IN ('safety_incident', 'harassment', 'accident', 'other')),
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'under_review', 'resolved', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_trip_safety_reports_trip_id ON trip_safety_reports(trip_id);
ALTER TABLE trip_safety_reports ENABLE ROW LEVEL SECURITY;
-- Admin-only, same rationale as support_tickets - no authenticated/anon
-- policies. Filing IS allowed from the mobile apps, but routed through the
-- file-trip-safety-report Edge Function (service_role), not a direct
-- authenticated INSERT policy, so the function can atomically exclude that
-- trip's recordings from the retention-deletion path in the same
-- transaction as creating the report.

ALTER TABLE trip_recordings
  ADD CONSTRAINT trip_recordings_released_report_id_fkey
  FOREIGN KEY (released_report_id) REFERENCES trip_safety_reports(id) ON DELETE SET NULL;

-- ============================================================================
-- PART 6: trip-recordings storage bucket - private (inverse of the existing
-- public profile-pictures bucket). INSERT-only for a trip participant
-- uploading their own segment; no SELECT/UPDATE/DELETE for authenticated at
-- all, so nobody - including the uploader - can read a recording back
-- through the client SDK. service_role bypasses storage RLS by default
-- (same precedent already relied on for driver-documents signed URLs).
-- ============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('trip-recordings', 'trip-recordings', false)
ON CONFLICT (id) DO NOTHING;

-- Path convention: <trip_id>/<uploader_user_id>/<segment_uuid>.m4a
CREATE POLICY "Trip participants can upload their own recording segments"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'trip-recordings'
    AND (storage.foldername(name))[2] = auth.uid()::text
    AND EXISTS (
      SELECT 1 FROM trips t
      WHERE t.id::text = (storage.foldername(name))[1]
        AND (
          t.passenger_id = auth.uid()
          OR EXISTS (SELECT 1 FROM drivers d WHERE d.id = t.driver_id AND d.user_id = auth.uid())
        )
    )
  );

-- ============================================================================
-- PART 7: get_trip_recording_consent_status() - lets each party see their
-- own status plus whether the OTHER party has responded, without exposing
-- the other party's user_id/row directly (RLS on trip_recording_consents
-- only ever returns the caller's own row).
-- ============================================================================

CREATE FUNCTION public.get_trip_recording_consent_status(p_trip_id UUID)
RETURNS TABLE (
  consent_required BOOLEAN,
  my_status TEXT,
  other_party_status TEXT
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM trips t
    WHERE t.id = p_trip_id
      AND (
        t.passenger_id = auth.uid()
        OR EXISTS (SELECT 1 FROM drivers d WHERE d.id = t.driver_id AND d.user_id = auth.uid())
      )
  ) THEN
    RAISE EXCEPTION 'Not authorized to view this trip''s consent status' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    c_mine.consent_required,
    c_mine.consent_status,
    c_other.consent_status
  FROM trip_recording_consents c_mine
  LEFT JOIN trip_recording_consents c_other
    ON c_other.trip_id = c_mine.trip_id AND c_other.user_id <> c_mine.user_id
  WHERE c_mine.trip_id = p_trip_id AND c_mine.user_id = auth.uid();
END;
$$;

REVOKE ALL ON FUNCTION public.get_trip_recording_consent_status(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_trip_recording_consent_status(UUID) TO authenticated;

-- ============================================================================
-- PART 8: respond_to_recording_consent() - lets a trip participant grant or
-- decline recording consent for their own row (creating it on first
-- response). SECURITY DEFINER so it can verify trip participation
-- server-side rather than trusting the client, same pattern as
-- fulfill_ride_request().
-- ============================================================================

CREATE FUNCTION public.respond_to_recording_consent(p_trip_id UUID, p_granted BOOLEAN)
RETURNS trip_recording_consents
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_trip trips%ROWTYPE;
  v_role TEXT;
  v_row trip_recording_consents%ROWTYPE;
BEGIN
  SELECT * INTO v_trip FROM trips WHERE id = p_trip_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Trip not found' USING ERRCODE = 'P0002';
  END IF;

  IF v_trip.passenger_id = auth.uid() THEN
    v_role := 'passenger';
  ELSIF EXISTS (SELECT 1 FROM drivers d WHERE d.id = v_trip.driver_id AND d.user_id = auth.uid()) THEN
    v_role := 'driver';
  ELSE
    RAISE EXCEPTION 'Not authorized to respond for this trip' USING ERRCODE = '42501';
  END IF;

  INSERT INTO trip_recording_consents (trip_id, user_id, role, consent_required, consent_status, responded_at)
  VALUES (
    p_trip_id, auth.uid(), v_role, COALESCE(v_trip.recording_consent_required, TRUE),
    CASE WHEN p_granted THEN 'granted' ELSE 'declined' END, now()
  )
  ON CONFLICT (trip_id, user_id) DO UPDATE
    SET consent_status = CASE WHEN p_granted THEN 'granted' ELSE 'declined' END,
        responded_at = now(),
        updated_at = now()
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.respond_to_recording_consent(UUID, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.respond_to_recording_consent(UUID, BOOLEAN) TO authenticated;

-- ============================================================================
-- PART 9: accept_ride_offer_as() - CREATE OR REPLACE to additionally set
-- trips.recording_consent_required at trip-creation time. Body is otherwise
-- byte-for-byte identical to 20240708000001_stripe_payments.sql's version.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.accept_ride_offer_as(p_offer_id UUID, p_driver_user_id UUID)
RETURNS trips
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_offer ride_offers%ROWTYPE;
  v_ride rides%ROWTYPE;
  v_trip trips%ROWTYPE;
BEGIN
  SELECT * INTO v_offer FROM ride_offers WHERE id = p_offer_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Offer not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_offer.status <> 'pending' THEN
    RAISE EXCEPTION 'Offer is no longer pending' USING ERRCODE = 'P0001';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM drivers d WHERE d.id = v_offer.driver_id AND d.user_id = p_driver_user_id) THEN
    RAISE EXCEPTION 'Not authorized to accept this offer' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_ride FROM rides WHERE id = v_offer.ride_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ride not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_ride.seats_available < v_offer.seats_requested THEN
    UPDATE ride_offers SET status = 'expired', responded_at = CURRENT_TIMESTAMP WHERE id = p_offer_id;
    RAISE EXCEPTION 'Not enough seats available for this offer' USING ERRCODE = 'P0001';
  END IF;

  UPDATE rides SET seats_available = seats_available - v_offer.seats_requested, updated_at = CURRENT_TIMESTAMP
  WHERE id = v_ride.id;

  INSERT INTO trips (passenger_id, driver_id, ride_id, from_location, to_location,
                      departure_time, arrival_time, final_price, status, recording_consent_required)
  VALUES (v_offer.passenger_id, v_ride.driver_id, v_ride.id, v_ride.from_location, v_ride.to_location,
          v_ride.departure_time, v_ride.arrival_time, v_offer.offered_price * v_offer.seats_requested, 'confirmed',
          public.trip_requires_recording_consent(v_ride.from_location, v_ride.to_location))
  RETURNING * INTO v_trip;

  UPDATE ride_offers SET status = 'accepted', responded_at = CURRENT_TIMESTAMP,
    trip_id = v_trip.id, updated_at = CURRENT_TIMESTAMP
  WHERE id = p_offer_id;

  UPDATE ride_offers SET status = 'expired', responded_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
  WHERE ride_id = v_ride.id AND status = 'pending' AND id <> p_offer_id
    AND (SELECT seats_available FROM rides WHERE id = v_ride.id) <= 0;

  RETURN v_trip;
END;
$$;

REVOKE ALL ON FUNCTION public.accept_ride_offer_as(UUID, UUID) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.accept_ride_offer_as(UUID, UUID) TO service_role;
