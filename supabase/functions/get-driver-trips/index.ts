// Supabase Edge Function: get-driver-trips
//
// Why this exists:
// The original `trips` SELECT RLS policy (from the first migration) compares
// auth.uid() directly against trips.driver_id — but trips.driver_id
// references drivers.id (the drivers table's own primary key), not
// users.id/auth.uid(). A driver's auth.uid() can never equal a drivers.id
// value, so the policy silently returns zero rows for every driver-side
// trip query. The correct fix is a migration
// (20240705000001_fix_trips_select_policy.sql), but this Supabase project's
// SQL Editor role does not have owner privileges on the `trips` table
// (confirmed via repeated "must be owner of relation trips" errors, even
// after attempting ALTER TABLE ... OWNER TO), so the policy can't be
// corrected directly. This function works around that by reading trips with
// the service_role key, which bypasses RLS entirely.
//
// Deploy with:
//   supabase functions deploy get-driver-trips
//
// Invoke from the client with supabase-js:
//   const { data, error } = await supabase.functions.invoke('get-driver-trips', {
//     body: { driverId },
//   });

import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed. Use POST.' }, 405);
  }

  let body: { driverId?: string };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const { driverId } = body;
  if (!driverId || typeof driverId !== 'string') {
    return jsonResponse({ error: 'driverId is required and must be a string.' }, 400);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return jsonResponse({ error: 'Missing Authorization header.' }, 401);
  }
  const jwt = authHeader.replace(/^Bearer\s+/i, '');

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  const authClient = createClient(supabaseUrl, serviceRoleKey);
  const {
    data: { user },
    error: userError,
  } = await authClient.auth.getUser(jwt);

  if (userError || !user) {
    return jsonResponse({ error: 'Invalid or expired session. Please sign in again.' }, 401);
  }

  const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Defense in depth: verify driverId actually belongs to the authenticated user.
  const { data: driver, error: driverError } = await serviceClient
    .from('drivers')
    .select('id, user_id')
    .eq('id', driverId)
    .maybeSingle();

  if (driverError) {
    console.error('Failed to verify driver:', driverError);
    return jsonResponse({ error: 'Failed to verify driver.' }, 500);
  }
  if (!driver || driver.user_id !== user.id) {
    return jsonResponse({ error: 'driverId does not belong to the authenticated user.' }, 403);
  }

  // Security audit finding EDGE-02: this used to select passenger:users(*),
  // sharing the passenger's full row (email, phone, stripe_customer_id,
  // expo_push_token) with the driver. Narrowed to the display fields the
  // driver app's trip list actually renders.
  const { data, error } = await serviceClient
    .from('trips')
    .select(`
      *,
      passenger:users(first_name, last_name, avatar_url),
      ride:rides(*)
    `)
    .eq('driver_id', driverId)
    .is('hidden_by_driver_at', null)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Database error fetching driver trips:', error);
    return jsonResponse({ error: 'Failed to fetch trips.' }, 500);
  }

  return jsonResponse({ data }, 200);
});
