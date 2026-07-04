import { requireAdmin } from '@/lib/supabase/admin-guard';

export async function POST(request: Request) {
  try {
    // Verify caller is an admin
    const { serviceClient } = await requireAdmin();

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
    console.error('Create admin error:', error);

    if (error instanceof Error && error.message.includes('Not an admin')) {
      return Response.json(
        { error: 'You must be an admin to create admin accounts' },
        { status: 403 }
      );
    }

    return Response.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
