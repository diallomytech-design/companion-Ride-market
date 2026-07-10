// Supabase Edge Function: send-message
//
// Why this exists:
// `messages` rows carry a denormalized `passenger_id`/`driver_user_id` pair
// so that RLS never has to subquery into `trips` (see the migration comment
// in 20240707000001_messaging_system.sql for the full reasoning - the short
// version is that `trips`' own SELECT policy is broken for the driver side
// and can't be fixed on this project, so anything that inherits its RLS via
// a subquery inherits the same blindness). That denormalization has to be
// trustworthy, which means clients can never be allowed to set
// passenger_id/driver_user_id themselves - only this function (via
// service_role, bypassing RLS) resolves them from the real trip and writes
// the row. INSERT is revoked from authenticated/anon entirely at the DB
// level, so this is the only path a message can be created through.
//
// Deploy with:
//   supabase functions deploy send-message
//
// Invoke from the client with supabase-js:
//   const { data, error } = await supabase.functions.invoke('send-message', {
//     body: { tripId, body: text },
//   });

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { sendPushNotification } from '../_shared/sendPushNotification.ts';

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

  let requestBody: { tripId?: string; body?: string };
  try {
    requestBody = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const { tripId } = requestBody;
  const text = requestBody.body?.trim();

  if (!tripId || typeof tripId !== 'string') {
    return jsonResponse({ error: 'tripId is required and must be a string.' }, 400);
  }
  if (!text) {
    return jsonResponse({ error: 'Message body cannot be empty.' }, 400);
  }
  if (text.length > 2000) {
    return jsonResponse({ error: 'Message body must be 2000 characters or fewer.' }, 400);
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
    .select('id, passenger_id, status, completed_at, driver:drivers(user_id)')
    .eq('id', tripId)
    .maybeSingle();

  if (tripError) {
    console.error('Failed to look up trip:', tripError);
    return jsonResponse({ error: 'Failed to look up trip.' }, 500);
  }
  if (!trip) {
    return jsonResponse({ error: 'Trip not found.' }, 404);
  }

  const driverUserId = (trip as any).driver?.user_id as string | undefined;
  if (!driverUserId) {
    return jsonResponse({ error: 'Trip has no associated driver.' }, 500);
  }

  const isParticipant = trip.passenger_id === user.id || driverUserId === user.id;
  if (!isParticipant) {
    return jsonResponse({ error: 'You do not have access to this trip.' }, 403);
  }

  if (trip.status === 'cancelled') {
    return jsonResponse({ error: 'This trip was cancelled - messaging is no longer available.' }, 409);
  }

  // Completed trips get a 24h grace window for practical follow-ups ("left
  // my phone in your car") before messaging locks - matches Uber/Lyft/
  // BlaBlaCar, which don't leave chat open indefinitely once there's no
  // ongoing trip relationship. completed_at is stamped by a DB trigger
  // (trips_stamp_completed_at) the moment status flips to 'completed', so
  // this is accurate regardless of which code path completed the trip.
  if (trip.status === 'completed' && trip.completed_at) {
    const hoursSinceCompletion = (Date.now() - new Date(trip.completed_at).getTime()) / (1000 * 60 * 60);
    if (hoursSinceCompletion > 24) {
      return jsonResponse({ error: 'This trip ended over 24 hours ago - messaging is now closed.' }, 409);
    }
  }

  const { data: message, error: insertError } = await serviceClient
    .from('messages')
    .insert({
      trip_id: tripId,
      sender_id: user.id,
      passenger_id: trip.passenger_id,
      driver_user_id: driverUserId,
      body: text,
    })
    .select()
    .single();

  if (insertError) {
    console.error('Failed to send message:', insertError);
    return jsonResponse({ error: 'Failed to send message.' }, 500);
  }

  const recipientId = user.id === trip.passenger_id ? driverUserId : trip.passenger_id;
  await sendPushNotification(serviceClient, recipientId, 'New message', text.slice(0, 100), {
    type: 'message',
    tripId,
  });

  return jsonResponse({ data: message }, 200);
});
