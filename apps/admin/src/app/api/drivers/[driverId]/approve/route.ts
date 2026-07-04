import { requireAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(
  _request: NextRequest,
  { params }: { params: { driverId: string } }
) {
  try {
    const { user, serviceClient } = await requireAdmin();
    const driverId = params.driverId;

    // Call the admin_review_driver_documents RPC to approve all documents
    const { data, error } = await serviceClient.rpc(
      'admin_review_driver_documents',
      {
        p_driver_id: driverId,
        p_decision: 'approved',
        p_reviewer_id: user.id,
        p_doc_ids: null, // null = all documents
      }
    );

    if (error) throw error;

    return NextResponse.json({ driver: data });
  } catch (error) {
    console.error('Error approving driver:', error);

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
      { error: error instanceof Error ? error.message : 'Failed to approve' },
      { status: 500 }
    );
  }
}
