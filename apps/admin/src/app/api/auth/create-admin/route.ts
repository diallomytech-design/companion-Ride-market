import { requireSuperAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { logAdminAction } from '@/lib/adminAudit';

export const dynamic = 'force-dynamic';
export async function POST(request: Request) {
  try {
    // Security audit ADMIN-02: creating admins (and choosing their role) must
    // be superadmin-only — a 'reviewer' must never be able to mint another
    // admin, let alone a superadmin.
    const { serviceClient, user } = await requireSuperAdmin();

    const { email, password, role } = await request.json();

    if (!email || !password || !role) {
      return Response.json(
        { error: 'Email, password, and role are required' },
        { status: 400 }
      );
    }

    if (!['reviewer', 'superadmin'].includes(role)) {
      return Response.json(
        { error: 'Invalid role. Must be reviewer or superadmin' },
        { status: 400 }
      );
    }

    // Create user in Supabase auth using service role
    const { data: authData, error: authError } = await serviceClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm the user
    });

    if (authError) {
      console.error('Auth error:', authError);
      return Response.json(
        { error: authError.message || 'Failed to create user' },
        { status: 400 }
      );
    }

    if (!authData.user) {
      return Response.json(
        { error: 'User creation returned no user data' },
        { status: 500 }
      );
    }

    // Add to admins table
    const { error: adminError } = await serviceClient
      .from('admins')
      .insert([
        {
          user_id: authData.user.id,
          role,
        },
      ]);

    if (adminError) {
      console.error('Admin table error:', adminError);
      // Try to delete the auth user since admin row creation failed
      await serviceClient.auth.admin.deleteUser(authData.user.id).catch(() => {});

      return Response.json(
        { error: adminError.message || 'Failed to create admin record' },
        { status: 400 }
      );
    }

    await logAdminAction(serviceClient, user.id, 'create_admin', 'admin', authData.user.id, { email, role });

    return Response.json(
      {
        success: true,
        message: `Admin account created for ${email}`,
        user: {
          id: authData.user.id,
          email: authData.user.email,
          role,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof UnauthorizedError) return Response.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return Response.json({ error: error.message }, { status: 403 });

    console.error('Create admin error:', error);
    return Response.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
