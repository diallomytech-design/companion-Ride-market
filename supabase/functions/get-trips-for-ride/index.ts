// Supabase Edge Function: get-trips-for-ride
//
// Why this exists:
// Two screens need to see every passenger booked on a given ride (a ride can
// have multiple seats booked by different passengers, each as its own
// `trips` row sharing one ride_id):
//   - The driver's Ride Detail screen (see all passengers on a ride they posted)
//   - A passenger's Trip Detail screen (see co-passengers on a ride they booked)
//
// Two RLS gaps block this on the client:
//   1. The `trips` SELECT policy compares auth.uid() against trips.driver_id,
//      but that column references drivers.id, not users.id — so a driver's
//      own trip queries return zero rows (see get-driver-trips for the same
//      issue in more detail).
//   2. There is no policy at all letting a passenger see OTHER passengers'
//      trip rows on a shared ride — only their own row.
// The correct fix is two migrations
//   (20240705000001_fix_trips_select_policy.sql,
//    20240705000002_trips_copassenger_visibility.sql)
// but this Supabase project's SQL Editor role lacks owner privileges on
// `trips` (confirmed via repeated "must be owner of relation trips" errors,
// even after attempting ALTER TABLE ... OWNER TO), so this function works
// around both gaps using the service_role key, which bypasses RLS entirely.
// Authorization is re-implemented here instead: the caller must either be
// the ride's driver, or already have their own trip on this ride_id.
//
// Deploy with:
//   supabase functions deploy get-trips-for-ride
//
// Invoke from the client with supabase-js:
//   const { data, error } = await supabase.functions.invoke('get-trips-for-ride', {
//     body: { rideId },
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

  let body: { rideId?: string };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const { rideId } = body;
  if (!rideId || typeof rideId !== 'string') {
    return jsonResponse({ error: 'rideId is required and must be a string.' }, 400);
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

  // Authorization: caller must be the ride's driver, or already have their
  // own trip on this ride_id (a co-passenger).
  const { data: ride, error: rideError } = await serviceClient
    .from('rides')
    .select('id, driver_id, driver:drivers(user_id)')
    .eq('id', rideId)
    .maybeSingle();

  if (rideError) {
    console.error('Failed to look up ride:', rideError);
    return jsonResponse({ error: 'Failed to look up ride.' }, 500);
  }
  if (!ride) {
    return jsonResponse({ error: 'Ride not found.' }, 404);
  }

  const isDriver = (ride as any).driver?.user_id === user.id;

  let isCoPassenger = false;
  if (!isDriver) {
    // .limit(1) rather than .maybeSingle(): a passenger can legitimately have
    // more than one trip on the same ride_id (e.g. booked it more than
    // once), and .maybeSingle() throws (PGRST116) rather than just picking
    // one when more than one row matches.
    const { data: ownTrips, error: ownTripError } = await serviceClient
      .from('trips')
      .select('id')
      .eq('ride_id', rideId)
      .eq('passenger_id', user.id)
      .limit(1);

    if (ownTripError) {
      console.error('Failed to verify passenger access:', ownTripError);
      return jsonResponse({ error: 'Failed to verify access.' }, 500);
    }
    isCoPassenger = (ownTrips?.length ?? 0) > 0;
  }

  if (!isDriver && !isCoPassenger) {
    return jsonResponse({ error: 'You do not have access to this ride.' }, 403);
  }

  // Security audit finding EDGE-02: this used to select passenger:users(*),
  // sharing every co-passenger's full row (email, phone, stripe_customer_id,
  // expo_push_token) with the driver AND with every other co-passenger on a
  // shared ride. Narrowed to just the display fields the UI renders.
  const { data, error } = await serviceClient
    .from('trips')
    .select(`
      *,
      passenger:users(id, first_name, last_name, avatar_url)
    `)
    .eq('ride_id', rideId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Database error fetching trips for ride:', error);
    return jsonResponse({ error: 'Failed to fetch trips.' }, 500);
  }

  return jsonResponse({ data }, 200);
});
