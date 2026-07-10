import { supabase } from './client';
import { extractFunctionErrorMessage } from './functionError';

// A passenger's standing "request a ride" row, created when a search finds
// no matching posted rides. Not payment-coupled and not tied to an
// existing `rides` row (unlike ride_offers) - see
// 20240728000001_ride_requests.sql for why it needs its own table.
export interface RideRequest {
  id: string;
  passenger_id: string;
  from_location: string;
  to_location: string;
  desired_departure_time: string;
  seats_requested: number;
  max_price_per_seat: number;
  status: 'open' | 'fulfilled' | 'cancelled' | 'expired';
  // 'private' means the passenger wants exclusive use of whatever vehicle
  // fulfills this request - see 20240729000001_private_ride_requests.sql for
  // the reservation mechanism this actually enforces.
  ride_type: 'shared' | 'private';
  fulfilled_by_ride_id: string | null;
  expires_at: string;
  created_at: string;
  updated_at: string;
}

// Driver-facing row shape returned by getOpenRideRequests, joined with the
// requesting passenger's display info.
export interface OpenRideRequest extends RideRequest {
  passenger: {
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
  } | null;
}

export interface CreateRideRequestInput {
  fromLocation: string;
  toLocation: string;
  desiredDepartureTime: string;
  seats: number;
  maxPricePerSeat: number;
  rideType: 'shared' | 'private';
}

// No payment involved at creation time (unlike ride_offers), so this is a
// plain RLS-protected insert from the client - no Edge Function needed.
export const createRideRequest = async (passengerId: string, input: CreateRideRequestInput) => {
  try {
    const { data, error } = await supabase
      .from('ride_requests')
      .insert({
        passenger_id: passengerId,
        from_location: input.fromLocation,
        to_location: input.toLocation,
        desired_departure_time: input.desiredDepartureTime,
        seats_requested: input.seats,
        max_price_per_seat: input.maxPricePerSeat,
        ride_type: input.rideType,
      })
      .select()
      .single();

    if (error) throw error;
    return { data: data as RideRequest, error: null };
  } catch (error) {
    console.error('Create ride request error:', error);
    return { data: null, error };
  }
};

export const getMyRideRequests = async (passengerId: string) => {
  try {
    const { data, error } = await supabase
      .from('ride_requests')
      .select('*')
      .eq('passenger_id', passengerId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { data: (data as RideRequest[] | null) ?? [], error: null };
  } catch (error) {
    console.error('Get my ride requests error:', error);
    return { data: null, error };
  }
};

export const cancelRideRequest = async (requestId: string) => {
  try {
    const { data, error } = await supabase
      .from('ride_requests')
      .update({ status: 'cancelled' })
      .eq('id', requestId)
      .select()
      .single();

    if (error) throw error;
    return { data: data as RideRequest, error: null };
  } catch (error) {
    console.error('Cancel ride request error:', error);
    return { data: null, error };
  }
};

// Driver-facing. Routed through the get_open_ride_requests() RPC rather
// than a direct embedded-join query: a plain `.select('*, passenger:users(...)')`
// silently comes back with passenger: null for every row, since passenger
// `users` rows are self-only under RLS and a blocked embedded resource
// doesn't error, it just omits - see 20240730000001_open_ride_requests_rpc.sql
// (same bug already hit once for ride_offers, fixed there the same way via
// get_driver_incoming_offers()). The RPC itself still enforces "any
// authenticated driver, market-wide" - same "not personalized" precedent as
// get_driver_city_demand() - just via auth.uid() inside SECURITY DEFINER
// instead of RLS on the client-facing query.
export const getOpenRideRequests = async () => {
  try {
    const { data, error } = await supabase.rpc('get_open_ride_requests');

    if (error) throw error;
    const reshaped = (data || []).map((row: any) => ({
      id: row.id,
      passenger_id: row.passenger_id,
      from_location: row.from_location,
      to_location: row.to_location,
      desired_departure_time: row.desired_departure_time,
      seats_requested: row.seats_requested,
      max_price_per_seat: row.max_price_per_seat,
      status: row.status,
      ride_type: row.ride_type,
      fulfilled_by_ride_id: row.fulfilled_by_ride_id,
      expires_at: row.expires_at,
      created_at: row.created_at,
      updated_at: row.updated_at,
      passenger: {
        first_name: row.passenger_first_name,
        last_name: row.passenger_last_name,
        avatar_url: row.passenger_avatar_url,
      },
    }));
    return { data: reshaped as OpenRideRequest[], error: null };
  } catch (error) {
    console.error('Get open ride requests error:', error);
    return { data: null, error };
  }
};

// Routed through an Edge Function rather than a direct RPC call: the RPC
// itself is a plain authenticated-callable function (see
// fulfill_ride_request() - no payment, no service-role needed for the DB
// write), but notifying the passenger requires reading their push token,
// which RLS blocks a driver from doing directly. See
// supabase/functions/fulfill-ride-request/index.ts.
export const fulfillRideRequest = async (requestId: string, rideId: string) => {
  try {
    const { data, error: fnError } = await supabase.functions.invoke('fulfill-ride-request', {
      body: { requestId, rideId },
    });
    if (fnError) {
      const message = await extractFunctionErrorMessage(fnError, 'errors.fulfillRideRequest');
      throw new Error(message);
    }
    return { data: data?.data as RideRequest, error: null };
  } catch (error) {
    console.error('Fulfill ride request error:', error);
    return { data: null, error };
  }
};
