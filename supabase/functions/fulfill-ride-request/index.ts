// Supabase Edge Function: fulfill-ride-request
//
// Driver-only. Links a passenger's standing ride_requests row to the normal
// `rides` row the driver just posted for it, then notifies the passenger.
// Deliberately NOT payment-coupled - fulfill_ride_request() only touches
// ride_requests (see 20240728000001_ride_requests.sql); the passenger still
// books and pays through the existing search -> PaymentConfirmation ->
// createPaymentIntent -> confirmRideOffer flow, unchanged.
//
// The RPC is called through a client built with the CALLING DRIVER's own
// JWT (not service-role): fulfill_ride_request() authorizes via auth.uid()
// internally, and a service-role client has no auth.uid(), which would fail
// its ownership check. Only the notification step (reading the passenger's
// push token, which RLS blocks the driver from doing directly) needs the
// service-role client.
//
// Deploy with:
//   supabase functions deploy fulfill-ride-request
//
// Invoke from the client with supabase-js:
//   const { data, error } = await supabase.functions.invoke('fulfill-ride-request', {
//     body: { requestId, rideId },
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

  let body: { requestId?: string; rideId?: string };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const { requestId, rideId } = body;
  if (!requestId || typeof requestId !== 'string') {
    return jsonResponse({ error: 'requestId is required and must be a string.' }, 400);
  }
  if (!rideId || typeof rideId !== 'string') {
    return jsonResponse({ error: 'rideId is required and must be a string.' }, 400);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return jsonResponse({ error: 'Missing Authorization header.' }, 401);
  }
  const jwt = authHeader.replace(/^Bearer\s+/i, '');

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  // User-context client: fulfill_ride_request() authorizes via auth.uid()
  // internally, so this call must carry the calling driver's own JWT rather
  // than the service-role key.
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: request, error: fulfillError } = await userClient.rpc('fulfill_ride_request', {
    p_request_id: requestId,
    p_ride_id: rideId,
  });

  if (fulfillError) {
    return jsonResponse({ error: fulfillError.message }, 409);
  }

  const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  await sendPushNotification(
    serviceClient,
    (request as any).passenger_id,
    'Ride Available!',
    'A driver posted a ride matching your request.',
    { type: 'ride_request', requestId }
  );

  return jsonResponse({ data: request }, 200);
});
