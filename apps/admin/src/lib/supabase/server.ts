import 'server-only';
import { createClient } from '@supabase/supabase-js';

// CRITICAL: SUPABASE_SERVICE_ROLE_KEY is NEVER exposed to the browser.
// This file can ONLY be imported from server-side code (Route Handlers, Server Actions, Server Components).
// The `import 'server-only'` statement above enforces this at build time.

export const createServiceRoleSupabase = () =>
  createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
