-- Companion Ride - Storage Buckets
-- Adds: profile-pictures bucket for user avatars and vehicle photos

-- ============================================================================
-- Profile Pictures bucket (public, for avatars and vehicle photos)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('profile-pictures', 'profile-pictures', true)
ON CONFLICT (id) DO NOTHING;

-- Anyone can read profile pictures (public)
CREATE POLICY "Anyone can read profile pictures"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'profile-pictures');

-- Users can upload their own profile pictures
-- Path convention: <auth.uid()>/avatar.jpg or <auth.uid()>/vehicle.jpg
CREATE POLICY "Users can upload their own profile pictures"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'profile-pictures'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Users can update (re-upload) their own profile pictures
CREATE POLICY "Users can update their own profile pictures"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'profile-pictures'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'profile-pictures'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Users can delete their own profile pictures
CREATE POLICY "Users can delete their own profile pictures"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'profile-pictures'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
