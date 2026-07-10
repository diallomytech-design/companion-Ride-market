import { requireAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { logAdminAction } from '@/lib/adminAudit';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export async function POST(
  request: NextRequest,
  { params }: { params: { driverId: string } }
) {
  try {
    // Security audit ADMIN-03: the reviewer identity must come from the
    // verified session, never a client-supplied body field.
    const { serviceClient, user } = await requireAdmin();
    const driverId = params.driverId;
    const body = await request.json();
    const { rejectionReason } = body;

    if (!rejectionReason || !rejectionReason.trim()) {
      return NextResponse.json({ error: 'Rejection reason is required' }, { status: 400 });
    }

    const { data, error } = await serviceClient.rpc(
      'admin_review_driver_documents',
      {
        p_driver_id: driverId,
        p_decision: 'rejected',
        p_reviewer_id: user.id,
        p_doc_ids: null,
        p_rejection_reason: rejectionReason,
      }
    );

    if (error) throw error;

    if (!data) {
      return NextResponse.json({ error: 'RPC returned no data', driver: null }, { status: 500 });
    }

    await logAdminAction(serviceClient, user.id, 'reject_driver', 'driver', driverId, { rejectionReason });

    return NextResponse.json({ driver: data });
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Reject driver error:', error);
    return NextResponse.json({ error: 'Failed to reject' }, { status: 500 });
  }
}
