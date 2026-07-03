-- Companion Ride - Driver Admin Foundation
-- Adds: admins table, driver_documents table, document storage bucket, admin_review_driver_documents RPC, realtime

-- ============================================================================
-- PART 1: Admins table — for driver document review/approval
-- ============================================================================

CREATE TABLE admins (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'reviewer' CHECK (role IN ('reviewer', 'superadmin')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE admins ENABLE ROW LEVEL SECURITY;

-- UX-only "am I admin" check for client-side gating. NOT the security boundary.
-- Real authorization happens server-side in the admin app's Next.js route handlers.
CREATE POLICY "Users can check their own admin row" ON admins
  FOR SELECT USING (auth.uid() = user_id);

-- No INSERT/UPDATE/DELETE policy — admins table populated exclusively via SQL by superuser.
REVOKE INSERT, UPDATE, DELETE ON admins FROM authenticated, anon;

-- ============================================================================
-- PART 2: Driver Documents table — license, insurance, vehicle reg, selfie
-- ============================================================================

CREATE TABLE driver_documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id UUID NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  doc_type TEXT NOT NULL CHECK (doc_type IN ('license', 'insurance', 'vehicle_registration', 'selfie')),
  storage_path TEXT NOT NULL,           -- e.g. '<auth.uid()>/license.jpg' — matches storage object path
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  rejection_reason TEXT,
  reviewed_by UUID REFERENCES admins(user_id),
  reviewed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- One row per (driver, doc_type) so re-upload replaces rather than duplicates
CREATE UNIQUE INDEX idx_driver_documents_driver_doctype ON driver_documents(driver_id, doc_type);
CREATE INDEX idx_driver_documents_status ON driver_documents(status);
CREATE INDEX idx_driver_documents_driver_id ON driver_documents(driver_id);

ALTER TABLE driver_documents ENABLE ROW LEVEL SECURITY;

-- Drivers can view their own documents
CREATE POLICY "Drivers can view their own documents" ON driver_documents
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM drivers d WHERE d.id = driver_documents.driver_id AND d.user_id = auth.uid())
  );

-- Drivers can insert their own pending documents
CREATE POLICY "Drivers can insert their own pending documents" ON driver_documents
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM drivers d WHERE d.id = driver_documents.driver_id AND d.user_id = auth.uid())
  );

-- Drivers can update storage_path (re-upload) only while pending or rejected
CREATE POLICY "Drivers can update path of their own non-approved documents" ON driver_documents
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM drivers d WHERE d.id = driver_documents.driver_id AND d.user_id = auth.uid())
    AND status IN ('pending', 'rejected')
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM drivers d WHERE d.id = driver_documents.driver_id AND d.user_id = auth.uid())
  );

-- Column-level grants: drivers can only write storage_path (+ driver_id/doc_type on insert)
-- status, rejection_reason, reviewed_by, reviewed_at are admin/service-role only
REVOKE INSERT, UPDATE ON driver_documents FROM authenticated;
GRANT INSERT (driver_id, doc_type, storage_path) ON driver_documents TO authenticated;
GRANT UPDATE (storage_path) ON driver_documents TO authenticated;

-- Trigger for updated_at
CREATE TRIGGER driver_documents_updated_at
  BEFORE UPDATE ON driver_documents FOR EACH ROW
  EXECUTE FUNCTION handle_user_update();

-- ============================================================================
-- PART 3: Storage bucket for driver documents (private, not public)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('driver-documents', 'driver-documents', false)
ON CONFLICT (id) DO NOTHING;

-- Path convention: <auth.uid()>/<doc_type>.<ext>
-- storage.foldername(name) returns the first path segment as text

CREATE POLICY "Drivers can upload their own documents"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'driver-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Drivers can read their own documents"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'driver-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Drivers can replace their own documents"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'driver-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  ) WITH CHECK (
    bucket_id = 'driver-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- No DELETE policy — documents retained for audit trail
-- service_role bypasses storage RLS by default, so admin app can read/sign URLs

-- ============================================================================
-- PART 4: Admin RPC — approve/reject driver documents atomically
-- ============================================================================

CREATE OR REPLACE FUNCTION public.admin_review_driver_documents(
  p_driver_id UUID,
  p_decision TEXT,              -- 'approved' or 'rejected'
  p_reviewer_id UUID,           -- admins.user_id calling this (service_role has no auth.uid())
  p_doc_ids UUID[] DEFAULT NULL,     -- NULL = all docs; else only these rows
  p_rejection_reason TEXT DEFAULT NULL
) RETURNS drivers
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_driver drivers%ROWTYPE;
  v_all_approved BOOLEAN;
BEGIN
  IF p_decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'decision must be approved or rejected' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM admins WHERE user_id = p_reviewer_id) THEN
    RAISE EXCEPTION 'Reviewer is not an admin' USING ERRCODE = '42501';
  END IF;

  -- Update targeted documents
  UPDATE driver_documents
  SET status = p_decision,
      rejection_reason = CASE WHEN p_decision = 'rejected' THEN p_rejection_reason ELSE NULL END,
      reviewed_by = p_reviewer_id,
      reviewed_at = CURRENT_TIMESTAMP,
      updated_at = CURRENT_TIMESTAMP
  WHERE driver_id = p_driver_id
    AND (p_doc_ids IS NULL OR id = ANY(p_doc_ids));

  -- Update driver verification based on decision
  IF p_decision = 'rejected' THEN
    -- Any rejection immediately un-verifies the driver
    UPDATE drivers SET verified = FALSE, updated_at = CURRENT_TIMESTAMP
    WHERE id = p_driver_id RETURNING * INTO v_driver;
  ELSE
    -- Only flip verified=true once ALL four required doc types are approved
    SELECT COUNT(*) = 4 INTO v_all_approved
    FROM driver_documents
    WHERE driver_id = p_driver_id AND status = 'approved'
      AND doc_type IN ('license', 'insurance', 'vehicle_registration', 'selfie');

    UPDATE drivers SET verified = v_all_approved, updated_at = CURRENT_TIMESTAMP
    WHERE id = p_driver_id RETURNING * INTO v_driver;
  END IF;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Driver not found' USING ERRCODE = 'P0002';
  END IF;
  RETURN v_driver;
END;
$$;

-- Only service_role can call this
REVOKE ALL ON FUNCTION public.admin_review_driver_documents(UUID, TEXT, UUID, UUID[], TEXT) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.admin_review_driver_documents(UUID, TEXT, UUID, UUID[], TEXT) TO service_role;

-- ============================================================================
-- PART 5: Realtime — enable subscriptions for document updates
-- ============================================================================

ALTER PUBLICATION supabase_realtime ADD TABLE driver_documents;
ALTER TABLE driver_documents REPLICA IDENTITY FULL;
