// Supabase Edge Function: cancel-ride-offer
//
// Passenger-only. Lets a passenger cancel their own still-pending ride
// request, releasing the Stripe hold placed at create-payment-intent time.
// Mirrors the decline branch of respond-ride-offer, but authorized against
// the offer's passenger instead of its driver.
//
// Deploy with:
//   supabase functions deploy cancel-ride-offer
//
// Invoke from the client with supabase-js:
//   const { data, error } = await supabase.functions.invoke('cancel-ride-offer', {
//     body: { offerId },
//   });

import { createClient } from 'jsr:@supabase/supabase-js@2';
import Stripe from 'npm:stripe@^17.0.0';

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

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
  apiVersion: '2024-06-20',
  httpClient: Stripe.createFetchHttpClient(),
});

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed. Use POST.' }, 405);
  }

  let body: { offerId?: string };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const { offerId } = body;
  if (!offerId || typeof offerId !== 'string') {
    return jsonResponse({ error: 'offerId is required and must be a string.' }, 400);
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

  const { data: offer, error: offerError } = await serviceClient
    .from('ride_offers')
    .select('id, passenger_id')
    .eq('id', offerId)
    .maybeSingle();

  if (offerError) {
    console.error('Failed to look up offer:', offerError);
    return jsonResponse({ error: 'Failed to look up offer.' }, 500);
  }
  if (!offer) {
    return jsonResponse({ error: 'Offer not found.' }, 404);
  }
  if (offer.passenger_id !== user.id) {
    return jsonResponse({ error: 'You are not authorized to cancel this offer.' }, 403);
  }

  const { data: payment, error: paymentError } = await serviceClient
    .from('payments')
    .select('stripe_payment_intent_id')
    .eq('ride_offer_id', offerId)
    .maybeSingle();

  if (paymentError || !payment) {
    return jsonResponse({ error: 'No payment record found for this offer.' }, 500);
  }

  await stripe.paymentIntents.cancel(payment.stripe_payment_intent_id).catch(() => {});

  const { data: cancelledOffer, error: cancelError } = await serviceClient.rpc('cancel_ride_offer_as', {
    p_offer_id: offerId,
    p_actor_user_id: user.id,
    p_new_status: 'cancelled',
  });

  if (cancelError) {
    return jsonResponse({ error: cancelError.message }, 409);
  }

  await serviceClient.from('payments').update({ status: 'canceled' }).eq('ride_offer_id', offerId);

  return jsonResponse({ data: cancelledOffer }, 200);
});
