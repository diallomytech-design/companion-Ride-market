import { supabase } from './client';
import { extractFunctionErrorMessage } from './functionError';
import { withNetworkRetry } from './retry';

export const searchRides = async (from: string, to: string) => {
  try {
    // City-only, case-insensitive match: the driver's posted location may be
    // stored as "Philadelphia, PA" (from the driver app's autocomplete) while
    // the passenger's search is free text like "philadelphia" — an exact
    // match would silently exclude every real result.
    const { data, error } = await supabase
      .from('rides')
      .select(`
        *,
        driver:drivers(id, vehicle_type, license_plate, rating, verified, user:users(first_name, last_name, avatar_url))
      `)
      .ilike('from_location', `%${from.trim()}%`)
      .ilike('to_location', `%${to.trim()}%`)
      .eq('status', 'active')
      .gt('seats_available', 0)
      // A ride held for a private ride-request fulfillment (see
      // 20240729000001_private_ride_requests.sql) shouldn't surface in
      // normal search - RLS already blocks other passengers from seeing it,
      // this just avoids relying on an RLS-filtered row silently vanishing.
      .or(`reserved_for_request_id.is.null,reserved_until.lt.${new Date().toISOString()}`)
      .order('departure_time', { ascending: true });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Search rides error:', error);
    return { data: null, error };
  }
};

// Global "leaving soon" feed for the passenger Home screen — active rides
// with open seats, soonest departure first, not scoped to any particular
// route (unlike searchRides, which requires from/to). Only fetches the
// driver rating + first name, since that's all the Home screen card renders.
export const getUpcomingRides = async (limit: number = 5) => {
  try {
    const { data, error } = await supabase
      .from('rides')
      .select(`
        *,
        driver:drivers(rating, user:users(first_name))
      `)
      .eq('status', 'active')
      .gt('seats_available', 0)
      .gte('departure_time', new Date().toISOString())
      .or(`reserved_for_request_id.is.null,reserved_until.lt.${new Date().toISOString()}`)
      .order('departure_time', { ascending: true })
      .limit(limit);

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Get upcoming rides error:', error);
    return { data: null, error };
  }
};

export const bookRide = async (rideId: string, seats: number = 1) => {
  try {
    const { data, error } = await supabase
      .rpc('book_ride_now', { p_ride_id: rideId, p_seats: seats });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Book ride error:', error);
    return { data: null, error };
  }
};

export const createRide = async (driverId: string, rideInfo: {
  from_location: string;
  to_location: string;
  departure_time: string;
  arrival_time: string;
  distance?: number;
  duration?: number;
  base_price: number;
  price_per_seat: number;
  seats_available: number;
  comfort_level?: string;
  amenities?: string[];
  stops?: number;
}) => {
  try {
    // Wrapped in withNetworkRetry: a device's very first network request
    // after app launch can fail with a bare `TypeError: Network request
    // failed` before the OS networking stack has warmed up, even though the
    // identical request succeeds moments later - retrying transparently
    // here avoids surfacing that transient blip as a "failed to post" error.
    const { data, error } = await withNetworkRetry(async () =>
      await supabase
        .from('rides')
        .insert([{
          driver_id: driverId,
          from_location: rideInfo.from_location,
          to_location: rideInfo.to_location,
          departure_time: rideInfo.departure_time,
          arrival_time: rideInfo.arrival_time,
          distance: rideInfo.distance || null,
          duration: rideInfo.duration || null,
          base_price: rideInfo.base_price,
          price_per_seat: rideInfo.price_per_seat,
          seats_available: rideInfo.seats_available,
          comfort_level: rideInfo.comfort_level || 'economy',
          amenities: rideInfo.amenities || [],
          stops: rideInfo.stops || 0,
        }])
        .select()
        .single()
    );

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Create ride error:', error);
    return { data: null, error };
  }
};

// Single-ride refetch for the ride detail screen — called on focus so
// seats_available/status changes (e.g. an offer got accepted, or the ride
// was cancelled) while the screen is open aren't left showing a stale
// snapshot from the list screen's navigation params.
export const getRideById = async (rideId: string) => {
  try {
    const { data, error } = await supabase
      .from('rides')
      .select('*')
      .eq('id', rideId)
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Get ride by id error:', error);
    return { data: null, error };
  }
};

// Single-ride fetch with the same driver/user join shape searchRides uses -
// needed for the "private ride fulfilled, pre-lock full seat count" payment
// flow (TripsScreen's Requests tab), which needs driver display info that
// getRideById's select('*') does not include.
export const getRideForBooking = async (rideId: string) => {
  try {
    const { data, error } = await supabase
      .from('rides')
      .select(`
        *,
        driver:drivers(id, vehicle_type, license_plate, rating, verified, user:users(first_name, last_name, avatar_url))
      `)
      .eq('id', rideId)
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Get ride for booking error:', error);
    return { data: null, error };
  }
};

export const getDriverRides = async (driverId: string) => {
  try {
    const { data, error } = await supabase
      .from('rides')
      .select('*')
      .eq('driver_id', driverId)
      .order('departure_time', { ascending: false });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Get driver rides error:', error);
    return { data: null, error };
  }
};

// Routed through an Edge Function (service_role) rather than a direct table
// update: cancelling an entire posted ride now needs to cascade a full
// Stripe refund + notification to every passenger with a confirmed/ongoing
// trip on it, and update the driver's cancellation_rate - see
// supabase/functions/cancel-ride/index.ts.
export const cancelRide = async (rideId: string, reason: string) => {
  try {
    const { data: fnData, error: fnError } = await supabase.functions.invoke('cancel-ride', {
      body: { rideId, reason },
    });

    if (fnError) {
      const message = await extractFunctionErrorMessage(fnError, 'errors.cancelRide');
      throw new Error(message);
    }

    return { data: (fnData as { data?: unknown })?.data ?? null, error: null };
  } catch (error) {
    console.error('Cancel ride error:', error);
    return { data: null, error };
  }
};
