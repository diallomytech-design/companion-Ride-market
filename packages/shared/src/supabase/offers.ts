import { supabase } from './client';
import { extractFunctionErrorMessage } from './functionError';

// createRideOffer (a plain client-side INSERT) has been removed: `ride_offers`
// INSERT is now revoked from `authenticated` entirely (see
// 20240708000001_stripe_payments.sql) — an offer can only be created via
// confirmRideOffer (payments.ts), after a real Stripe payment authorization
// is verified server-side. This closes the bypass a passenger would
// otherwise have to skip payment by inserting an offer directly.

export const getPassengerOffers = async (passengerId: string) => {
  try {
    const { data, error } = await supabase
      .from('ride_offers')
      .select(`
        *,
        ride:rides(*),
        driver:drivers(user:users(*))
      `)
      .eq('passenger_id', passengerId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Get passenger offers error:', error);
    return { data: null, error };
  }
};

// Routed through get_driver_incoming_offers() rather than a direct client
// query embedding `passenger:users(*)` - that embed is silently nulled out
// by RLS (passenger `users` rows are self-only), which meant the driver
// app never actually showed the requesting passenger's name/photo. The RPC
// is SECURITY DEFINER and scoped to the calling driver via auth.uid()
// internally (the driverId param below is unused for the query itself and
// kept only so existing callers don't need to change).
export const getDriverIncomingOffers = async (_driverId: string) => {
  try {
    const { data, error } = await supabase.rpc('get_driver_incoming_offers');

    if (error) throw error;
    const reshaped = (data || []).map((row: any) => ({
      id: row.id,
      seats_requested: row.seats_requested,
      offered_price: row.offered_price,
      message: row.message,
      expires_at: row.expires_at,
      ride: {
        from_location: row.ride_from_location,
        to_location: row.ride_to_location,
        departure_time: row.ride_departure_time,
        price_per_seat: row.ride_price_per_seat,
      },
      passenger: {
        first_name: row.passenger_first_name,
        last_name: row.passenger_last_name,
        avatar_url: row.passenger_avatar_url,
      },
    }));
    return { data: reshaped, error: null };
  } catch (error) {
    console.error('Get driver incoming offers error:', error);
    return { data: null, error };
  }
};

// Decline/accept/cancel all now route through Edge Functions (service_role)
// rather than a direct RPC call or plain update, because every branch has to
// touch the passenger's Stripe PaymentIntent (capture on accept, cancel on
// decline/cancel) — the Stripe secret key can never be used client-side.
// Signatures are unchanged from before, so callers (the driver app's
// IncomingOffersScreen/HomeScreen) require no changes.

export const acceptRideOffer = async (offerId: string) => {
  try {
    const { data, error: fnError } = await supabase.functions.invoke('respond-ride-offer', {
      body: { offerId, decision: 'accept' },
    });
    if (fnError) {
      const message = await extractFunctionErrorMessage(fnError, 'errors.acceptOffer');
      throw new Error(message);
    }
    return { data: data?.data, error: null };
  } catch (error) {
    console.error('Accept ride offer error:', error);
    return { data: null, error };
  }
};

export const declineRideOffer = async (offerId: string) => {
  try {
    const { data, error: fnError } = await supabase.functions.invoke('respond-ride-offer', {
      body: { offerId, decision: 'decline' },
    });
    if (fnError) {
      const message = await extractFunctionErrorMessage(fnError, 'errors.declineOffer');
      throw new Error(message);
    }
    return { data: data?.data, error: null };
  } catch (error) {
    console.error('Decline ride offer error:', error);
    return { data: null, error };
  }
};

export const cancelRideOffer = async (offerId: string) => {
  try {
    const { data, error: fnError } = await supabase.functions.invoke('cancel-ride-offer', {
      body: { offerId },
    });
    if (fnError) {
      const message = await extractFunctionErrorMessage(fnError, 'errors.cancelOffer');
      throw new Error(message);
    }
    return { data: data?.data, error: null };
  } catch (error) {
    console.error('Cancel ride offer error:', error);
    return { data: null, error };
  }
};
