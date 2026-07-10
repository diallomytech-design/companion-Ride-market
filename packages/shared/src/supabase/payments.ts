import { supabase } from './client';
import { extractFunctionErrorMessage } from './functionError';

// Step 1 of booking a ride: places a Stripe authorization hold (no charge)
// for `seats` at the ride's listed price per seat. Returns everything the
// client needs to present Stripe's Payment Sheet. Does not create a
// ride_offers row — that only happens after the Payment Sheet succeeds, via
// confirmRideOffer below.
export const createPaymentIntent = async (rideId: string, seats: number = 1, promoCode: string | null = null) => {
  try {
    const { data, error: fnError } = await supabase.functions.invoke('create-payment-intent', {
      body: { rideId, seats, promoCode },
    });
    if (fnError) {
      const message = await extractFunctionErrorMessage(fnError, 'errors.startPayment');
      throw new Error(message);
    }
    return { data: data?.data, error: null };
  } catch (error) {
    console.error('Create payment intent error:', error);
    return { data: null, error };
  }
};

// Step 2: called after the Payment Sheet reports the card was authorized.
// Re-verifies the authorization server-side and creates the ride_offers row
// (status 'pending') plus its linked payments row.
export const confirmRideOffer = async (
  rideId: string,
  paymentIntentId: string,
  seats: number = 1,
  message: string | null = null
) => {
  try {
    const { data, error: fnError } = await supabase.functions.invoke('confirm-ride-offer', {
      body: { rideId, paymentIntentId, seats, message },
    });
    if (fnError) {
      const msg = await extractFunctionErrorMessage(fnError, 'errors.sendRideRequest');
      throw new Error(msg);
    }
    return { data: data?.data, error: null };
  } catch (error) {
    console.error('Confirm ride offer error:', error);
    return { data: null, error };
  }
};
