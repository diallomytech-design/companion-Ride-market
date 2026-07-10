import type { SupabaseClient } from '@supabase/supabase-js';

// Records a privileged admin action to admin_activity_log (security audit
// finding ADMIN-04 — there was previously no audit trail at all for
// approvals, refunds, settings changes, or admin creation/removal).
// Best-effort: a logging failure should never block the actual admin action,
// so errors are swallowed after a console.error rather than thrown.
export async function logAdminAction(
  serviceClient: SupabaseClient,
  adminUserId: string,
  action: string,
  targetType?: string | null,
  targetId?: string | null,
  details?: Record<string, unknown> | null
) {
  const { error } = await serviceClient.from('admin_activity_log').insert({
    admin_user_id: adminUserId,
    action,
    target_type: targetType ?? null,
    target_id: targetId ?? null,
    details: details ?? null,
  });
  if (error) {
    console.error('Failed to write admin activity log:', error);
  }
}
