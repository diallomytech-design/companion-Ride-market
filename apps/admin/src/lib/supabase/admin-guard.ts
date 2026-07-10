import 'server-only';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { createServiceRoleSupabase } from './server';

export class UnauthorizedError extends Error {
  constructor(message: string = 'Unauthorized') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends Error {
  constructor(message: string = 'Forbidden') {
    super(message);
    this.name = 'ForbiddenError';
  }
}

export async function requireAdmin() {
  // Step 1: Identify the caller via their session cookie using the anon key
  // This respects RLS — we're just checking who they are
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: any }[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch (error) {
            console.error('Failed to set cookies:', error);
          }
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new UnauthorizedError('Not authenticated');

  // Step 2: Independently re-verify admins membership using the SERVICE ROLE client
  // This is the ACTUAL security boundary — not the client-side "isAdmin" check
  const serviceClient = createServiceRoleSupabase();
  const { data: adminRow, error } = await serviceClient
    .from('admins')
    .select('user_id, role')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) {
    console.error('Error checking admin status:', error);
    throw new ForbiddenError('Admin check failed');
  }

  if (!adminRow) throw new ForbiddenError('Not an admin');

  return { user, adminRow, serviceClient };
}

// Same identity/membership check as requireAdmin(), plus a role check for
// actions that must never be reachable by a 'reviewer' admin: creating or
// removing other admins, granting superadmin, and other platform-wide
// changes. Reuses requireAdmin() rather than duplicating the cookie/session
// logic, so there's exactly one place that establishes "who is this caller."
export async function requireSuperAdmin() {
  const result = await requireAdmin();
  if (result.adminRow.role !== 'superadmin') {
    throw new ForbiddenError('Superadmin access required');
  }
  return result;
}
