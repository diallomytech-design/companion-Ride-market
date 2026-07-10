import { requireAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { logAdminAction } from '@/lib/adminAudit';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  try {
    const { serviceClient, user } = await requireAdmin();
    const body = await request.json();
    const { status } = body;

    const { data, error } = await serviceClient
      .from('promotions')
      .update({ status })
      .eq('id', params.id)
      .select()
      .single();

    if (error) throw error;

    await logAdminAction(serviceClient, user.id, 'update_promotion', 'promotion', params.id, { status });

    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Update promotion error:', error);
    return NextResponse.json({ error: 'Failed to update promotion' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  try {
    const { serviceClient, user } = await requireAdmin();
    const { error } = await serviceClient.from('promotions').delete().eq('id', params.id);

    if (error) throw error;

    await logAdminAction(serviceClient, user.id, 'delete_promotion', 'promotion', params.id);

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Delete promotion error:', error);
    return NextResponse.json({ error: 'Failed to delete promotion' }, { status: 500 });
  }
}
