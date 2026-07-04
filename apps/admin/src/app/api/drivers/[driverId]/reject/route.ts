import { requireAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(
  request: NextRequest,
  { params }: { params: { driverId: string } }
) {
  try {
    const { user, serviceClient } = await requireAdmin();
    const driverId = params.driverId;
    const body = await request.json();
    const { rejectionReason } = body;

    if (!rejectionReason || !rejectionReason.trim()) {
      return NextResponse.json(
        { error: 'Rejection reason is required' },
        { status: 400 }
      );
    }

    // Call the admin_review_driver_documents RPC to reject all documents
    const { data, error } = await serviceClient.rpc(
      'admin_review_driver_documents',
      {
        p_driver_id: driverId,
        p_decision: 'rejected',
        p_reviewer_id: user.id,
        p_doc_ids: null, // null = all documents
        p_rejection_reason: rejectionReason,
      }
    );

    if (error) throw error;

    return NextResponse.json({ driver: data });
  } catch (error) {
    console.error('Error rejecting driver:', error);

    // Return proper HTTP status codes for auth errors
    if (error instanceof UnauthorizedError) {
      return NextResponse.json(
        { error: error.message },
        { status: 401 }
      );
    }

    if (error instanceof ForbiddenError) {
      return NextResponse.json(
        { error: error.message },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to reject' },
      { status: 500 }
    );
  }
}
