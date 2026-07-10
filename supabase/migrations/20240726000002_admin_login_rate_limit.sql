-- Security audit finding ADMIN-05: no rate limiting or lockout existed on
-- admin login, so it was brute-forceable — meaningful given a compromised
-- low-privilege reviewer account previously could self-escalate (see
-- 20240725000001 / ADMIN-02 fix). Tracks every login attempt so the login
-- route can lock out an email after repeated failures within a short window.
-- Admin-only, matching the established convention for admin-managed tables.

CREATE TABLE admin_login_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  success BOOLEAN NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_admin_login_attempts_email_created_at ON admin_login_attempts(email, created_at);

ALTER TABLE admin_login_attempts ENABLE ROW LEVEL SECURITY;
-- Admin-only: no authenticated/anon policies granted, all access goes
-- through the login route's service-role client.
