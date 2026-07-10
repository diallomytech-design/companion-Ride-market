// Supabase Edge Function: confirm-ride-offer
//
// Second step of the payment flow, called by the client after Stripe's
// Payment Sheet reports the card was successfully authorized (client_secret
// from create-payment-intent). This function never trusts the client's word
// alone that the authorization succeeded — it re-retrieves the PaymentIntent
// from Stripe directly and checks its real status before creating anything.
//
// Only on a verified 'requires_capture' PaymentIntent does it call
// create_ride_offer_with_payment(), which atomically inserts the ride_offers
// row and its linked payments row. If that insert fails for any reason (ride
// filled up in the meantime, duplicate pending offer, etc.), the
// just-authorized PaymentIntent is canceled before returning an error, so a
// failed request never leaves a dangling hold on the passenger's card.
//
// Deploy with:
//   supabase functions deploy confirm-ride-offer
//
// Invoke from the client with supabase-js:
//   const { data, error } = await supabase.functions.invoke('confirm-ride-offer', {
//     body: { rideId, paymentIntentId, seats, message },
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

  let body: { rideId?: string; paymentIntentId?: string; seats?: number; message?: string | null };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const { rideId, paymentIntentId, message } = body;
  const seats = body.seats !== undefined ? body.seats : 1;
  if (!rideId || typeof rideId !== 'string') {
    return jsonResponse({ error: 'rideId is required and must be a string.' }, 400);
  }
  if (!paymentIntentId || typeof paymentIntentId !== 'string') {
    return jsonResponse({ error: 'paymentIntentId is required and must be a string.' }, 400);
  }
  // Security audit finding EDGE-03: seats was only checked for `> 0`.
  if (!Number.isInteger(seats) || seats < 1 || seats > 8) {
    return jsonResponse({ error: 'seats must be a whole number between 1 and 8.' }, 400);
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

  const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

  if (paymentIntent.metadata?.ride_id !== rideId || paymentIntent.metadata?.passenger_id !== user.id) {
    return jsonResponse({ error: 'This payment does not match the requested ride.' }, 403);
  }
  // The `seats` in this request body is independent of what create-payment-
  // intent actually authorized and charged for — without this check, a
  // passenger could authorize a hold for 1 seat, then confirm an offer
  // claiming 8, so the driver ends up giving away seats they were never paid
  // for. The metadata's seats count is the only value that was ever actually
  // priced, so it's the only value trusted here.
  if (paymentIntent.metadata?.seats !== String(seats)) {
    return jsonResponse({ error: 'Requested seats do not match the authorized payment.' }, 403);
  }
  if (paymentIntent.status !== 'requires_capture') {
    return jsonResponse({ error: `Payment was not successfully authorized (status: ${paymentIntent.status}).` }, 409);
  }

  const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: ride, error: rideError } = await serviceClient
    .from('rides')
    .select('id, driver_id, price_per_seat, seats_available, driver:drivers(user_id)')
    .eq('id', rideId)
    .maybeSingle();

  if (rideError || !ride) {
    await stripe.paymentIntents.cancel(paymentIntentId).catch(() => {});
    return jsonResponse({ error: 'Ride not found.' }, 404);
  }
  if (ride.seats_available < seats) {
    await stripe.paymentIntents.cancel(paymentIntentId).catch(() => {});
    return jsonResponse({ error: 'Not enough seats available on this ride anymore.' }, 409);
  }

  // Without this check, a second booking attempt on a ride the passenger
  // already has a pending (undecided) request for hits idx_ride_offers_
  // unique_pending and surfaces as a raw, unhelpful Postgres constraint
  // error. Catch it here instead: release the just-authorized hold (it's
  // redundant - the earlier request's hold is still in place) and tell the
  // passenger what's actually going on.
  const { data: existingPending } = await serviceClient
    .from('ride_offers')
    .select('id')
    .eq('ride_id', rideId)
    .eq('passenger_id', user.id)
    .eq('status', 'pending')
    .maybeSingle();

  if (existingPending) {
    await stripe.paymentIntents.cancel(paymentIntentId).catch(() => {});
    return jsonResponse(
      { error: 'You already have a pending request for this ride. Check your Offers to cancel it, or wait for the driver to respond.' },
      409
    );
  }

  const amount = paymentIntent.amount / 100;
  const promoCode = paymentIntent.metadata?.promo_code || null;
  const promotionId = paymentIntent.metadata?.promotion_id || null;
  const discountAmount = paymentIntent.metadata?.discount_amount
    ? Number(paymentIntent.metadata.discount_amount)
    : null;

  const { data: offer, error: offerError } = await serviceClient.rpc('create_ride_offer_with_payment', {
    p_ride_id: rideId,
    p_passenger_user_id: user.id,
    p_driver_id: ride.driver_id,
    p_offered_price: ride.price_per_seat,
    p_seats_requested: seats,
    p_message: message ?? null,
    p_stripe_payment_intent_id: paymentIntentId,
    p_amount: amount,
    p_promo_code: promoCode,
    p_promotion_id: promotionId,
    p_discount_amount: discountAmount,
  });

  if (offerError) {
    await stripe.paymentIntents.cancel(paymentIntentId).catch(() => {});
    console.error('Failed to create ride request:', offerError);
    return jsonResponse({ error: 'Failed to create ride request.' }, 500);
  }

  const driverUserId = (ride as any).driver?.user_id as string | undefined;
  if (driverUserId) {
    await sendPushNotification(
      serviceClient,
      driverUserId,
      'New Ride Request',
      'You have a new ride request — tap to review.',
      { type: 'offer', offerId: offer.id }
    );
  }

  return jsonResponse({ data: offer }, 200);
});
