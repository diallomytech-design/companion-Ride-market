// Supabase Edge Function: finalize-trip-recording
//
// The client uploads the raw audio bytes to the private trip-recordings
// storage bucket directly (storage RLS already scopes that write to the
// caller's own trip participation - see 20240731000001_trip_recording_safety.sql
// PART 6), then calls this function to write the trip_recordings metadata
// row using service_role. trip_recordings itself has NO authenticated
// INSERT policy at all, by design - this function is the only way a row
// gets created, and it re-derives storage_path server-side from the
// caller's own verified JWT rather than ever trusting a client-supplied
// path (same defensive pattern as insert-driver-document's EDGE-01 fix).
//
// Deploy with:
//   supabase functions deploy finalize-trip-recording
//
// Invoke from the client with supabase-js:
//   const { data, error } = await supabase.functions.invoke('finalize-trip-recording', {
//     body: { tripId, segmentId, role, durationSeconds, fileSizeBytes },
//   });

import { createClient } from 'jsr:@supabase/supabase-js@2';

const RETENTION_DAYS = Number(Deno.env.get('TRIP_RECORDING_RETENTION_DAYS') ?? '7');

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

  let body: {
    tripId?: string;
    segmentId?: string;
    role?: string;
    durationSeconds?: number;
    fileSizeBytes?: number;
  };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const { tripId, segmentId, role, durationSeconds, fileSizeBytes } = body;

  if (!tripId || typeof tripId !== 'string') {
    return jsonResponse({ error: 'tripId is required and must be a string.' }, 400);
  }
  if (!segmentId || typeof segmentId !== 'string') {
    return jsonResponse({ error: 'segmentId is required and must be a string.' }, 400);
  }
  if (role !== 'passenger' && role !== 'driver') {
    return jsonResponse({ error: "role must be 'passenger' or 'driver'." }, 400);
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
    .select('id, passenger_id, driver_id, recording_consent_required')
    .eq('id', tripId)
    .maybeSingle();

  if (tripError) {
    console.error('Failed to look up trip:', tripError);
    return jsonResponse({ error: 'Failed to look up trip.' }, 500);
  }
  if (!trip) {
    return jsonResponse({ error: 'Trip not found.' }, 404);
  }

  // Verify the caller is actually this trip's passenger or driver, and that
  // the claimed role matches which one they are - don't trust the
  // client-supplied role blindly.
  let isParticipant = false;
  if (role === 'passenger' && trip.passenger_id === user.id) {
    isParticipant = true;
  } else if (role === 'driver') {
    const { data: driver } = await serviceClient
      .from('drivers')
      .select('id')
      .eq('id', trip.driver_id)
      .eq('user_id', user.id)
      .maybeSingle();
    isParticipant = !!driver;
  }
  if (!isParticipant) {
    return jsonResponse({ error: 'Not authorized to upload a recording for this trip.' }, 403);
  }

  // Defense in depth: the client shouldn't have been recording at all
  // without consent, but don't trust it - verify a granted consent row
  // actually exists when this trip requires one.
  if (trip.recording_consent_required) {
    const { data: consent } = await serviceClient
      .from('trip_recording_consents')
      .select('consent_status')
      .eq('trip_id', tripId)
      .eq('user_id', user.id)
      .maybeSingle();
    if (consent?.consent_status !== 'granted') {
      return jsonResponse({ error: 'Recording consent has not been granted for this trip.' }, 403);
    }
  }

  const storagePath = `${tripId}/${user.id}/${segmentId}.m4a`;
  const expiresAt = new Date(Date.now() + RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await serviceClient
    .from('trip_recordings')
    .insert({
      trip_id: tripId,
      uploader_user_id: user.id,
      uploader_role: role,
      storage_path: storagePath,
      duration_seconds: typeof durationSeconds === 'number' ? Math.round(durationSeconds) : null,
      file_size_bytes: typeof fileSizeBytes === 'number' ? Math.round(fileSizeBytes) : null,
      status: 'stored',
      expires_at: expiresAt,
    })
    .select('id, trip_id, status, expires_at')
    .single();

  if (error) {
    console.error('Failed to save trip recording metadata:', error);
    return jsonResponse({ error: 'Failed to save recording.' }, 500);
  }

  return jsonResponse({ data }, 200);
});
