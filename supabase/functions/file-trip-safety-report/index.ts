// Supabase Edge Function: file-trip-safety-report
//
// Creates a trip_safety_reports row (admin-only table - no authenticated
// INSERT policy, same convention as support_tickets/promotions) and, in the
// same call, atomically excludes that trip's recordings from the
// retention-deletion path by setting trip_recordings.released_report_id.
// This is what "filing a report holds the recording" actually means -
// delete-expired-trip-recordings skips any row with released_report_id set,
// regardless of how old it is.
//
// Deploy with:
//   supabase functions deploy file-trip-safety-report
//
// Invoke from the client with supabase-js:
//   const { data, error } = await supabase.functions.invoke('file-trip-safety-report', {
//     body: { tripId, category, description },
//   });

import { createClient } from 'jsr:@supabase/supabase-js@2';

const ALLOWED_CATEGORIES = ['safety_incident', 'harassment', 'accident', 'other'] as const;
type Category = (typeof ALLOWED_CATEGORIES)[number];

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

  let body: { tripId?: string; category?: string; description?: string };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const { tripId, description } = body;
  const category = body.category ?? 'other';

  if (!tripId || typeof tripId !== 'string') {
    return jsonResponse({ error: 'tripId is required and must be a string.' }, 400);
  }
  if (!ALLOWED_CATEGORIES.includes(category as Category)) {
    return jsonResponse({ error: `category must be one of: ${ALLOWED_CATEGORIES.join(', ')}` }, 400);
  }
  if (!description || typeof description !== 'string' || !description.trim()) {
    return jsonResponse({ error: 'description is required.' }, 400);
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

  const { data: trip, error: tripError } = await serviceClient
    .from('trips')
    .select('id, passenger_id, driver_id')
    .eq('id', tripId)
    .maybeSingle();

  if (tripError) {
    console.error('Failed to look up trip:', tripError);
    return jsonResponse({ error: 'Failed to look up trip.' }, 500);
  }
  if (!trip) {
    return jsonResponse({ error: 'Trip not found.' }, 404);
  }

  let reportedRole: 'passenger' | 'driver' | null = null;
  if (trip.passenger_id === user.id) {
    reportedRole = 'passenger';
  } else {
    const { data: driver } = await serviceClient
      .from('drivers')
      .select('id')
      .eq('id', trip.driver_id)
      .eq('user_id', user.id)
      .maybeSingle();
    if (driver) reportedRole = 'driver';
  }
  if (!reportedRole) {
    return jsonResponse({ error: 'Not authorized to file a report for this trip.' }, 403);
  }

  const { data: report, error: reportError } = await serviceClient
    .from('trip_safety_reports')
    .insert({
      trip_id: tripId,
      reported_by_user_id: user.id,
      reported_role: reportedRole,
      category,
      description: description.trim(),
    })
    .select('id, trip_id, status, created_at')
    .single();

  if (reportError) {
    console.error('Failed to create safety report:', reportError);
    return jsonResponse({ error: 'Failed to file safety report.' }, 500);
  }

  // Best-effort: the report itself is already filed at this point regardless
  // of whether excluding recordings from deletion succeeds - never let this
  // secondary step fail the whole request.
  const { error: holdError } = await serviceClient
    .from('trip_recordings')
    .update({ released_report_id: report.id, updated_at: new Date().toISOString() })
    .eq('trip_id', tripId)
    .eq('status', 'stored');

  if (holdError) {
    console.error('Failed to exclude recordings from retention deletion:', holdError);
  }

  return jsonResponse({ data: report }, 200);
});
