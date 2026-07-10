// Supabase Edge Function: create-payment-intent
//
// First step of the "authorize on request, capture on accept" payment model:
// creates a manual-capture Stripe PaymentIntent for a ride request before any
// ride_offers row exists. This only places a hold on the passenger's card —
// it does not charge them and does not touch ride_offers/payments yet (that
// happens in confirm-ride-offer, after the Payment Sheet reports success).
//
// Uses the service_role key to read `rides`/`users` (bypassing RLS is not
// actually required here since a passenger can already read active rides and
// their own user row, but we use the same trusted client used everywhere
// else in this function for consistency and to write users.stripe_customer_id).
//
// Deploy with:
//   supabase functions deploy create-payment-intent
// Requires the STRIPE_SECRET_KEY secret:
//   supabase secrets set STRIPE_SECRET_KEY=sk_test_...
//
// Invoke from the client with supabase-js:
//   const { data, error } = await supabase.functions.invoke('create-payment-intent', {
//     body: { rideId, seats },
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

  let body: { rideId?: string; seats?: number; promoCode?: string };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const { rideId, promoCode } = body;
  const seats = body.seats !== undefined ? body.seats : 1;
  if (!rideId || typeof rideId !== 'string') {
    return jsonResponse({ error: 'rideId is required and must be a string.' }, 400);
  }
  // Security audit finding EDGE-03: seats was only checked for `> 0` — no
  // integer check and no upper bound, so a fractional or huge value flowed
  // straight into the Stripe amount calculation and the seats_requested
  // column.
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

  const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: ride, error: rideError } = await serviceClient
    .from('rides')
    .select('id, price_per_seat, seats_available, status, reserved_for_request_id, reserved_until, driver:drivers(user_id)')
    .eq('id', rideId)
    .maybeSingle();

  if (rideError) {
    console.error('Failed to look up ride:', rideError);
    return jsonResponse({ error: 'Failed to look up ride.' }, 500);
  }
  if (!ride || ride.status !== 'active') {
    return jsonResponse({ error: 'Ride not found or no longer active.' }, 404);
  }
  if (ride.seats_available < seats) {
    return jsonResponse({ error: 'Not enough seats available on this ride.' }, 409);
  }
  if ((ride as any).driver?.user_id === user.id) {
    return jsonResponse({ error: 'You cannot book your own ride.' }, 403);
  }
  // A ride fulfilling a "private" ride_request (20240729000001) is held for
  // that request's passenger until reserved_until. RLS already hides it from
  // search for everyone else, but this function runs as service_role and
  // bypasses RLS, so the hold must be re-checked here — the actual booking-
  // layer boundary, not just the discovery-layer one.
  if (ride.reserved_for_request_id) {
    const isExpired = ride.reserved_until && new Date(ride.reserved_until as string) < new Date();
    if (!isExpired) {
      const { data: reservingRequest } = await serviceClient
        .from('ride_requests')
        .select('passenger_id')
        .eq('id', ride.reserved_for_request_id)
        .maybeSingle();
      if (!reservingRequest || reservingRequest.passenger_id !== user.id) {
        return jsonResponse({ error: 'This ride is reserved for another passenger.' }, 403);
      }
    }
  }

  const { data: userRow, error: userRowError } = await serviceClient
    .from('users')
    .select('stripe_customer_id, email')
    .eq('id', user.id)
    .maybeSingle();

  if (userRowError || !userRow) {
    return jsonResponse({ error: 'Failed to look up user profile.' }, 500);
  }

  let customerId = userRow.stripe_customer_id as string | null;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: userRow.email,
      metadata: { user_id: user.id },
    });
    customerId = customer.id;
    await serviceClient.from('users').update({ stripe_customer_id: customerId }).eq('id', user.id);
  }

  const ephemeralKey = await stripe.ephemeralKeys.create(
    { customer: customerId },
    { apiVersion: '2024-06-20' }
  );

  const rawAmount = Math.round(ride.price_per_seat * seats * 100) / 100;

  let amount = rawAmount;
  let appliedPromotionId: string | null = null;
  let appliedPromoCode: string | null = null;
  let discountAmount = 0;

  if (promoCode) {
    const { data: promoResult, error: promoError } = await serviceClient.rpc('validate_promo_code', {
      p_code: promoCode,
      p_user_id: user.id,
      p_ride_price: rawAmount,
    });

    if (promoError) {
      console.error('Failed to validate promo code:', promoError);
      return jsonResponse({ error: 'Failed to validate promo code.' }, 500);
    }

    const result = Array.isArray(promoResult) ? promoResult[0] : promoResult;
    if (!result?.valid) {
      // A code was supplied but rejected — never silently fall back to full
      // price, since the passenger would then be charged more than the
      // amount they were shown/expected.
      return jsonResponse({ error: result?.reason || 'Invalid promo code.' }, 400);
    }

    amount = result.discounted_price;
    discountAmount = Math.round((rawAmount - amount) * 100) / 100;
    appliedPromotionId = result.promotion_id;
    appliedPromoCode = promoCode.toUpperCase();
  }

  const amountCents = Math.round(amount * 100);

  const paymentIntent = await stripe.paymentIntents.create({
    amount: amountCents,
    currency: 'usd',
    customer: customerId,
    capture_method: 'manual',
    automatic_payment_methods: { enabled: true },
    metadata: {
      ride_id: rideId,
      passenger_id: user.id,
      seats: String(seats),
      ...(appliedPromotionId
        ? {
            promo_code: appliedPromoCode!,
            promotion_id: appliedPromotionId,
            discount_amount: String(discountAmount),
          }
        : {}),
    },
  });

  return jsonResponse(
    {
      data: {
        clientSecret: paymentIntent.client_secret,
        customerId,
        ephemeralKey: ephemeralKey.secret,
        paymentIntentId: paymentIntent.id,
        amount,
        discountAmount,
      },
    },
    200
  );
});
