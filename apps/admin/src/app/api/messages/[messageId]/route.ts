import { requireAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { logAdminAction } from '@/lib/adminAudit';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Soft-delete only - never a hard DELETE. Sets deleted_at so the original
// content is preserved for dispute/audit purposes, while the passenger/
// driver see a "removed by admin" placeholder instead of the real text
// (see packages/shared/src/supabase/messages.ts's getMessages()).
export async function DELETE(_request: Request, { params }: { params: { messageId: string } }) {
  try {
    const { serviceClient, user } = await requireAdmin();
    const { error } = await serviceClient
      .from('messages')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', params.messageId);

    if (error) throw error;

    await logAdminAction(serviceClient, user.id, 'delete_message', 'message', params.messageId);

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Delete message error:', error);
    return NextResponse.json({ error: 'Failed to delete message' }, { status: 500 });
  }
}
