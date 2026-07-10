// Supabase Edge Function: cancel-trip
//
// Cancels an already-confirmed/ongoing trip, for either the passenger or the
// driver on it. Replaces the old direct client `updateTripStatus(tripId,
// 'cancelled')` call, which never touched the captured Stripe payment - a
// passenger cancelling kept being charged the full fare, and a driver
// cancelling left the passenger's money captured with nothing done about it.
//
// Cancellation policy (researched against Uber/Lyft/BlaBlaCar):
//   - Driver cancels: always a full refund to the passenger. Never a fee -
//     matches all three reference companies; accountability is tracked via
//     drivers.cancellation_rate (updated inside cancel_trip_as), not cash.
//   - Passenger cancels a confirmed trip, tiered by time until departure:
//       1. More than free_cancellation_window_hours before departure -> full refund
//       2. Inside that window but before departure -> refund (final_price - cancellation_fee)
//       3. At/after departure -> no refund (no-show)
//
// The actual status transition (trips.status, freeing the booked seat back
// onto the ride, recomputing the driver's cancellation_rate) happens
// atomically in cancel_trip_as() - see supabase/migrations/20240714000001_cancellation_policy.sql.
// This function computes the refund tier *before* calling that RPC (needs
// the pre-cancellation trip/payment state), then performs the Stripe
// refund and updates `payments` afterward.
//
// Deploy with:
//   supabase functions deploy cancel-trip
//
// Invoke from the client with supabase-js:
//   const { data, error } = await supabase.functions.invoke('cancel-trip', {
//     body: { tripId, reason },
//   });
// `reason` is required (a preset label, or "Other: <text>") - shown to the
// other party via the push notification below and stored on the trip.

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

  let body: { tripId?: string; reason?: string };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const { tripId, reason } = body;
  if (!tripId || typeof tripId !== 'string') {
    return jsonResponse({ error: 'tripId is required and must be a string.' }, 400);
  }
  if (!reason || typeof reason !== 'string' || !reason.trim()) {
    return jsonResponse({ error: 'A cancellation reason is required.' }, 400);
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
    .select('id, status, passenger_id, driver_id, ride_id, final_price, departure_time')
    .eq('id', tripId)
    .maybeSingle();

  if (tripError) {
    console.error('Failed to look up trip:', tripError);
    return jsonResponse({ error: 'Failed to look up trip.' }, 500);
  }
  if (!trip) {
    return jsonResponse({ error: 'Trip not found.' }, 404);
  }
  if (trip.status === 'cancelled' || trip.status === 'completed') {
    return jsonResponse({ error: `This trip is already ${trip.status}.` }, 409);
  }

  const { data: driverRow } = await serviceClient
    .from('drivers')
    .select('user_id')
    .eq('id', trip.driver_id)
    .maybeSingle();

  const isDriver = driverRow?.user_id === user.id;
  const isPassenger = trip.passenger_id === user.id;
  if (!isDriver && !isPassenger) {
    return jsonResponse({ error: 'You are not authorized to cancel this trip.' }, 403);
  }

  const { data: offer } = await serviceClient
    .from('ride_offers')
    .select('id')
    .eq('trip_id', tripId)
    .maybeSingle();

  // Older/legacy trips (created before the Stripe payment flow was fully
  // wired up, or seeded directly for testing) may have no linked ride_offer
  // or payments row at all. There's nothing to refund in that case - cancel
  // still needs to succeed (free the seat, update status/cancellation_rate),
  // it just skips the Stripe/payments step entirely.
  const payment = offer
    ? (
        await serviceClient
          .from('payments')
          .select('id, stripe_payment_intent_id, amount, status')
          .eq('ride_offer_id', offer.id)
          .maybeSingle()
      ).data
    : null;

  // Compute the refund tier before mutating anything.
  let tier: 'driver_cancel' | 'free' | 'late_fee' | 'no_show' | 'no_payment';
  let refundAmount: number;

  if (!payment) {
    tier = 'no_payment';
    refundAmount = 0;
  } else if (isDriver) {
    tier = 'driver_cancel';
    refundAmount = payment.amount;
  } else {
    const { data: policy } = await serviceClient
      .from('platform_settings')
      .select('free_cancellation_window_hours, cancellation_fee')
      .eq('id', 1)
      .maybeSingle();

    const windowHours = policy?.free_cancellation_window_hours ?? 24;
    const fee = policy?.cancellation_fee ?? 0;
    const now = Date.now();
    const departure = new Date(trip.departure_time).getTime();
    const hoursUntilDeparture = (departure - now) / (1000 * 60 * 60);

    if (hoursUntilDeparture > windowHours) {
      tier = 'free';
      refundAmount = payment.amount;
    } else if (now < departure) {
      tier = 'late_fee';
      refundAmount = Math.max(payment.amount - fee, 0);
    } else {
      tier = 'no_show';
      refundAmount = 0;
    }
  }

  const { data: updatedTrip, error: cancelError } = await serviceClient.rpc('cancel_trip_as', {
    p_trip_id: tripId,
    p_actor_user_id: user.id,
    p_reason: reason.trim(),
  });

  if (cancelError) {
    return jsonResponse({ error: cancelError.message }, 409);
  }

  if (payment && refundAmount > 0 && payment.status === 'captured') {
    try {
      await stripe.refunds.create({
        payment_intent: payment.stripe_payment_intent_id,
        amount: Math.round(refundAmount * 100),
      });
    } catch (refundError: any) {
      return jsonResponse(
        {
          error: `Trip cancelled, but the refund failed: ${refundError.message}. Please contact support.`,
          data: { trip: updatedTrip, tier, refundAmount: 0 },
        },
        502
      );
    }
  }

  if (payment) {
    await serviceClient
      .from('payments')
      .update({ status: 'canceled', refunded_amount: refundAmount })
      .eq('id', payment.id);
  }

  const notifyUserId = isDriver ? trip.passenger_id : driverRow?.user_id;
  if (notifyUserId) {
    const title = isDriver ? 'Trip Cancelled by Driver' : 'Trip Cancelled by Passenger';
    const notifyBody = isDriver
      ? `Your driver cancelled the trip (${reason.trim()}). You've been refunded $${refundAmount.toFixed(2)}.`
      : `The passenger cancelled this trip (${reason.trim()}).`;
    await sendPushNotification(serviceClient, notifyUserId, title, notifyBody, { type: 'trip', tripId });
  }

  return jsonResponse({ data: { trip: updatedTrip, tier, refundAmount } }, 200);
});
