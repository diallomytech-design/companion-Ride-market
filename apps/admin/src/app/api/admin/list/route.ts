import { requireSuperAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { logAdminAction } from '@/lib/adminAudit';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Security audit ADMIN-10: the admin roster (who has privileged platform
// access) is itself sensitive — restricted to superadmin, same as creating
// and removing admins below.
export async function GET() {
  try {
    const { serviceClient } = await requireSuperAdmin();

    const { data, error } = await serviceClient
      .from('admins')
      .select('user_id, role, created_at, users(email, first_name, last_name)')
      .order('created_at', { ascending: false });

    if (error) throw error;

    return NextResponse.json(data || []);
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Admin list error:', error);
    return NextResponse.json({ error: 'Failed to fetch admins' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    // Security audit ADMIN-02: removing an admin (including a superadmin)
    // must itself be superadmin-only.
    const { serviceClient, user } = await requireSuperAdmin();
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }
    if (userId === user.id) {
      return NextResponse.json({ error: 'Cannot remove your own admin access' }, { status: 400 });
    }

    const { error } = await serviceClient.from('admins').delete().eq('user_id', userId);

    if (error) throw error;

    await logAdminAction(serviceClient, user.id, 'remove_admin', 'admin', userId);

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Remove admin error:', error);
    return NextResponse.json({ error: 'Failed to remove admin' }, { status: 500 });
  }
}
