// Supabase Edge Function: cancel-ride
//
// Driver-only. Cancels an entire posted ride, cascading a full Stripe refund
// + notification to every passenger with a still-active (confirmed/ongoing)
// trip on it. Replaces the old direct client `cancelRide()` table update,
// which set rides.status='cancelled' but never touched affected trips,
// payments, or passengers - MyRidesScreen's cancel dialog literally said
// "Passengers will be notified" while doing nothing of the kind.
//
// Always a full refund (driver-initiated cancellation is never the
// passenger's financial problem - matches Uber/Lyft/BlaBlaCar), tracked via
// drivers.cancellation_rate (recomputed inside cancel_ride_as) rather than
// any monetary penalty to the driver.
//
// The actual status transitions (rides.status, every affected trip's
// status, recomputing cancellation_rate) happen atomically in
// cancel_ride_as() - see supabase/migrations/20240714000001_cancellation_policy.sql.
// This function then refunds/notifies for each trip that RPC reports as
// just-cancelled.
//
// Deploy with:
//   supabase functions deploy cancel-ride
//
// Invoke from the client with supabase-js:
//   const { data, error } = await supabase.functions.invoke('cancel-ride', {
//     body: { rideId, reason },
//   });
// `reason` is required (a preset label, or "Other: <text>") - shown to every
// affected passenger via the push notification below and stored on each trip.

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

  let body: { rideId?: string; reason?: string };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const { rideId, reason } = body;
  if (!rideId || typeof rideId !== 'string') {
    return jsonResponse({ error: 'rideId is required and must be a string.' }, 400);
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

  const { data: cancelledTrips, error: cancelError } = await serviceClient.rpc('cancel_ride_as', {
    p_ride_id: rideId,
    p_driver_user_id: user.id,
    p_reason: reason.trim(),
  });

  if (cancelError) {
    return jsonResponse({ error: cancelError.message }, 409);
  }

  const trips = (cancelledTrips || []) as Array<{ id: string; passenger_id: string }>;

  if (trips.length === 0) {
    return jsonResponse({ data: { cancelledTripCount: 0 } }, 200);
  }

  const tripIds = trips.map((t) => t.id);

  const { data: offers } = await serviceClient
    .from('ride_offers')
    .select('id, trip_id')
    .in('trip_id', tripIds);

  const offerIdByTripId = new Map((offers || []).map((o: any) => [o.trip_id, o.id]));
  const offerIds = Array.from(offerIdByTripId.values());

  const { data: payments } = await serviceClient
    .from('payments')
    .select('id, ride_offer_id, stripe_payment_intent_id, amount, status')
    .in('ride_offer_id', offerIds);

  const paymentByOfferId = new Map((payments || []).map((p: any) => [p.ride_offer_id, p]));

  for (const trip of trips) {
    const offerId = offerIdByTripId.get(trip.id);
    // Older/legacy trips may have no linked ride_offer/payments row (see the
    // same handling in cancel-trip/index.ts) - there's nothing to refund,
    // but the passenger must still be notified that their trip was cancelled.
    const payment = offerId ? paymentByOfferId.get(offerId) : null;

    if (payment) {
      if (payment.status === 'captured') {
        try {
          await stripe.refunds.create({
            payment_intent: payment.stripe_payment_intent_id,
            amount: Math.round(payment.amount * 100),
          });
        } catch (refundError) {
          console.error(`[cancel-ride] refund failed for trip ${trip.id}:`, refundError);
        }
      }

      await serviceClient
        .from('payments')
        .update({ status: 'canceled', refunded_amount: payment.amount })
        .eq('id', payment.id);
    }

    const refundNote = payment ? ' You have been fully refunded.' : '';
    await sendPushNotification(
      serviceClient,
      trip.passenger_id,
      'Ride Cancelled',
      `The driver cancelled this ride (${reason.trim()}).${refundNote}`,
      { type: 'trip', tripId: trip.id }
    );
  }

  return jsonResponse({ data: { cancelledTripCount: trips.length } }, 200);
});
