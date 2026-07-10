import { requireAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { logAdminAction } from '@/lib/adminAudit';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export async function POST(
  _request: NextRequest,
  { params }: { params: { driverId: string } }
) {
  try {
    // Security audit ADMIN-03: the reviewer identity must come from the
    // verified session, never a client-supplied body field — otherwise any
    // caller could impersonate a different admin in the review audit trail.
    const { serviceClient, user } = await requireAdmin();
    const driverId = params.driverId;

    const { data, error } = await serviceClient.rpc(
      'admin_review_driver_documents',
      {
        p_driver_id: driverId,
        p_decision: 'approved',
        p_reviewer_id: user.id,
        p_doc_ids: null,
        p_rejection_reason: null,
      }
    );

    if (error) throw error;

    if (!data) {
      return NextResponse.json({ error: 'RPC returned no data', driver: null }, { status: 500 });
    }

    await logAdminAction(serviceClient, user.id, 'approve_driver', 'driver', driverId);

    return NextResponse.json({ driver: data });
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Approve driver error:', error);
    return NextResponse.json({ error: 'Failed to approve' }, { status: 500 });
  }
}
