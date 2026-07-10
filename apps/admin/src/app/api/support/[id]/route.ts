import { requireAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { logAdminAction } from '@/lib/adminAudit';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  try {
    const { serviceClient, user } = await requireAdmin();
    const body = await request.json();
    const { status } = body;

    if (!status) {
      return NextResponse.json({ error: 'Status is required' }, { status: 400 });
    }

    const { data, error } = await serviceClient
      .from('support_tickets')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', params.id)
      .select()
      .single();

    if (error) throw error;

    await logAdminAction(serviceClient, user.id, 'update_support_ticket', 'support_ticket', params.id, { status });

    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Update ticket error:', error);
    return NextResponse.json({ error: 'Failed to update ticket' }, { status: 500 });
  }
}
