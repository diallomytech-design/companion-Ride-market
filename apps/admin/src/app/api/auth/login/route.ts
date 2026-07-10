import { createServerClient } from '@supabase/ssr';
import { createServiceRoleSupabase } from '@/lib/supabase/server';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;

// Security audit finding ADMIN-05: login previously went straight from the
// browser to supabase.auth.signInWithPassword with no rate limiting — an
// attacker could script unlimited password guesses against any known admin
// email. Routed through this server-side endpoint instead, which checks
// admin_login_attempts for recent failures before ever calling Supabase Auth.
export async function POST(request: Request) {
  let email: string, password: string;
  try {
    const body = await request.json();
    email = body.email;
    password = body.password;
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
    return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const serviceClient = createServiceRoleSupabase();

  const windowStart = new Date(Date.now() - LOCKOUT_WINDOW_MS).toISOString();
  const { count: recentFailures } = await serviceClient
    .from('admin_login_attempts')
    .select('id', { count: 'exact', head: true })
    .eq('email', normalizedEmail)
    .eq('success', false)
    .gte('created_at', windowStart);

  if ((recentFailures || 0) >= MAX_FAILED_ATTEMPTS) {
    return NextResponse.json(
      { error: 'Too many failed login attempts. Please try again in 15 minutes.' },
      { status: 429 }
    );
  }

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
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        },
      },
    }
  );

  const { error } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });

  await serviceClient.from('admin_login_attempts').insert({ email: normalizedEmail, success: !error });

  if (error) {
    // Generic message — don't reveal whether the email exists.
    return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  return NextResponse.json({ success: true });
}
