// Supabase Edge Function: respond-ride-offer
//
// Driver-only. Replaces the old direct RPC call/plain update the driver app
// used to make for accepting/declining an offer — now needs to happen
// server-side because both branches touch the passenger's Stripe
// PaymentIntent, which requires the Stripe secret key.
//
// accept: creates the trip (accept_ride_offer_as, same atomic logic as the
// original accept_ride_offer RPC), then captures the held payment. If the
// capture fails after the trip was already created (rare — e.g. the card was
// closed in the interim), reverts the trip/seats and marks the offer
// 'payment_failed' via revert_offer_payment_failure, so a captured trip and
// a failed charge never end up out of sync.
//
// decline: cancels the held payment (releases the hold, no charge), then
// marks the offer 'declined'.
//
// Deploy with:
//   supabase functions deploy respond-ride-offer
//
// Invoke from the client with supabase-js:
//   const { data, error } = await supabase.functions.invoke('respond-ride-offer', {
//     body: { offerId, decision: 'accept' | 'decline' },
//   });

import { createClient } from 'jsr:@supabase/supabase-js@2';
import Stripe from 'npm:stripe@^17.0.0';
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

  let body: { offerId?: string; decision?: string };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const { offerId, decision } = body;
  if (!offerId || typeof offerId !== 'string') {
    return jsonResponse({ error: 'offerId is required and must be a string.' }, 400);
  }
  if (decision !== 'accept' && decision !== 'decline') {
    return jsonResponse({ error: "decision must be 'accept' or 'decline'." }, 400);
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
    .select('id, status, passenger_id, driver:drivers(user_id)')
    .eq('id', offerId)
    .maybeSingle();

  if (offerError) {
    console.error('Failed to look up offer:', offerError);
    return jsonResponse({ error: 'Failed to look up offer.' }, 500);
  }
  if (!offer) {
    return jsonResponse({ error: 'Offer not found.' }, 404);
  }
  if ((offer as any).driver?.user_id !== user.id) {
    return jsonResponse({ error: 'You are not authorized to respond to this offer.' }, 403);
  }

  const { data: payment, error: paymentError } = await serviceClient
    .from('payments')
    .select('stripe_payment_intent_id')
    .eq('ride_offer_id', offerId)
    .maybeSingle();

  if (paymentError || !payment) {
    return jsonResponse({ error: 'No payment record found for this offer.' }, 500);
  }

  if (decision === 'accept') {
    const { data: trip, error: acceptError } = await serviceClient.rpc('accept_ride_offer_as', {
      p_offer_id: offerId,
      p_driver_user_id: user.id,
    });

    if (acceptError) {
      return jsonResponse({ error: acceptError.message }, 409);
    }

    try {
      await stripe.paymentIntents.capture(payment.stripe_payment_intent_id);
      await serviceClient.from('payments').update({ status: 'captured' }).eq('ride_offer_id', offerId);
      await sendPushNotification(
        serviceClient,
        offer.passenger_id,
        'Ride Confirmed!',
        'Your driver accepted your request.',
        { type: 'trip', tripId: trip.id }
      );
      return jsonResponse({ data: trip }, 200);
    } catch (captureError: any) {
      await serviceClient.rpc('revert_offer_payment_failure', {
        p_offer_id: offerId,
        p_trip_id: trip.id,
      });
      await serviceClient.from('payments').update({ status: 'failed' }).eq('ride_offer_id', offerId);
      return jsonResponse(
        { error: 'Payment could not be charged. This offer could not be accepted.' },
        402
      );
    }
  }

  // decision === 'decline'
  await stripe.paymentIntents.cancel(payment.stripe_payment_intent_id).catch(() => {});

  const { data: declinedOffer, error: declineError } = await serviceClient.rpc('cancel_ride_offer_as', {
    p_offer_id: offerId,
    p_actor_user_id: user.id,
    p_new_status: 'declined',
  });

  if (declineError) {
    return jsonResponse({ error: declineError.message }, 409);
  }

  await serviceClient.from('payments').update({ status: 'canceled' }).eq('ride_offer_id', offerId);

  await sendPushNotification(
    serviceClient,
    offer.passenger_id,
    'Request Declined',
    'The driver declined your ride request. Your card was not charged.',
    { type: 'offer', offerId }
  );

  return jsonResponse({ data: declinedOffer }, 200);
});
