-- Security audit finding ADMIN-04: no audit trail existed for any admin
-- action (approvals, refunds, settings changes, admin creation/removal).
-- This table records actor + action + target + timestamp for every
-- privileged admin operation, written from the admin app's API routes via
-- the service-role client. Admin-only, matching the established convention
-- for admin-managed tables (support_tickets, promotions, platform_settings)
-- — no authenticated/anon policies, all access goes through service-role.

CREATE TABLE admin_activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_admin_activity_log_created_at ON admin_activity_log(created_at);
CREATE INDEX idx_admin_activity_log_admin_user_id ON admin_activity_log(admin_user_id);

ALTER TABLE admin_activity_log ENABLE ROW LEVEL SECURITY;
-- Admin-only: no authenticated/anon policies granted, same rationale as
-- support_tickets/promotions/platform_settings.
