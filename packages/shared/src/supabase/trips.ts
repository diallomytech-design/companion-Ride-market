import { supabase } from './client';
import type { TripStatus } from './types';
import { extractFunctionErrorMessage } from './functionError';

// Lightweight replacement for calling getUserTrips() just to derive a
// completed-trip count (e.g. profile/home screen stats) — a single count-only
// query instead of pulling every trip row with a full driver+ride join.
export const getCompletedTripCount = async (userId: string) => {
  try {
    const { count, error } = await supabase
      .from('trips')
      .select('id', { count: 'exact', head: true })
      .eq('passenger_id', userId)
      .eq('status', 'completed');

    if (error) throw error;
    return { count: count || 0, error: null };
  } catch (error) {
    console.error('Get completed trip count error:', error);
    return { count: 0, error };
  }
};

// Only the driver/user fields the passenger trip list actually renders — no
// `ride` join (unused by any screen consuming this) and no full driver `user`
// row (avoids shipping phone/email/push-token/stripe_customer_id for a list
// that only ever shows a name + avatar).
const USER_TRIPS_SELECT = `
  *,
  driver:drivers(vehicle_type, license_plate, rating, user:users(first_name, last_name, avatar_url))
`;

export const getUserTrips = async (userId: string) => {
  try {
    const { data, error } = await supabase
      .from('trips')
      .select(USER_TRIPS_SELECT)
      .eq('passenger_id', userId)
      .is('hidden_by_passenger_at', null)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Get user trips error:', error);
    return { data: null, error };
  }
};

// Single-trip refetch for the trip detail screen — called on focus so a
// driver-side status/cancellation change made while the screen is open isn't
// left showing a stale snapshot from the list screen's navigation params.
export const getTripById = async (tripId: string) => {
  try {
    const { data, error } = await supabase
      .from('trips')
      .select(USER_TRIPS_SELECT)
      .eq('id', tripId)
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Get trip by id error:', error);
    return { data: null, error };
  }
};

// Soft-hides a past (completed/cancelled) trip from the caller's own trip
// list only - the row itself, and the other party's view of it, is
// untouched. Enforced server-side by hide_trip_for_self (SECURITY DEFINER,
// scoped to auth.uid() internally - callable directly, no Edge Function
// needed since nothing here touches Stripe/secrets).
export const hideTrip = async (tripId: string) => {
  try {
    const { data, error } = await supabase.rpc('hide_trip_for_self', { p_trip_id: tripId });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Hide trip error:', error);
    return { data: null, error };
  }
};

// Routed through an Edge Function (service_role) rather than a direct table
// query: the RLS policies on `trips` can't currently be corrected on this
// project (repeated "must be owner of relation trips" errors even via
// ALTER TABLE ... OWNER TO), so client-side reads are blocked for both the
// driver-visibility bug and the co-passenger-visibility gap. See
// supabase/functions/get-trips-for-ride/index.ts for the full explanation
// and the re-implemented authorization check.
export const getTripsForRide = async (rideId: string) => {
  try {
    const { data: fnData, error: fnError } = await supabase.functions.invoke('get-trips-for-ride', {
      body: { rideId },
    });

    if (fnError) {
      const message = await extractFunctionErrorMessage(fnError, 'errors.loadTripsForRide');
      throw new Error(message);
    }

    return { data: (fnData as { data?: unknown })?.data ?? null, error: null };
  } catch (error) {
    console.error('Get trips for ride error:', error);
    return { data: null, error };
  }
};

// Routed through an Edge Function (service_role) — see
// supabase/functions/get-driver-trips/index.ts for why the direct client
// query is blocked (the trips SELECT RLS policy compares auth.uid() against
// trips.driver_id, which is a drivers.id value, not a users.id/auth.uid()
// value, so it can never match).
export const getDriverTrips = async (driverId: string) => {
  try {
    const { data: fnData, error: fnError } = await supabase.functions.invoke('get-driver-trips', {
      body: { driverId },
    });

    if (fnError) {
      const message = await extractFunctionErrorMessage(fnError, 'errors.loadDriverTrips');
      throw new Error(message);
    }

    return { data: (fnData as { data?: unknown })?.data ?? null, error: null };
  } catch (error) {
    console.error('Get driver trips error:', error);
    return { data: null, error };
  }
};

export const rateTrip = async (tripId: string, rating: number, review: string) => {
  try {
    const { data, error } = await supabase
      .from('trips')
      .update({ rating, review })
      .eq('id', tripId)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Rate trip error:', error);
    return { data: null, error };
  }
};

export const updateTripStatus = async (tripId: string, status: TripStatus) => {
  try {
    const { data, error } = await supabase
      .from('trips')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', tripId)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Update trip status error:', error);
    return { data: null, error };
  }
};

// Routed through an Edge Function (service_role) rather than the direct
// `updateTripStatus` update above: cancelling a confirmed trip now needs to
// compute/apply the cancellation policy (tiered refund by time-until-
// departure for a passenger, always-full-refund + cancellation_rate update
// for a driver) and talk to Stripe - see supabase/functions/cancel-trip/index.ts.
export const cancelTrip = async (tripId: string, reason: string) => {
  try {
    const { data: fnData, error: fnError } = await supabase.functions.invoke('cancel-trip', {
      body: { tripId, reason },
    });

    if (fnError) {
      const message = await extractFunctionErrorMessage(fnError, 'errors.cancelTrip');
      throw new Error(message);
    }

    return { data: (fnData as { data?: CancelTripResult })?.data ?? null, error: null };
  } catch (error) {
    console.error('Cancel trip error:', error);
    return { data: null, error };
  }
};

export interface CancelTripResult {
  trip: unknown;
  tier: 'driver_cancel' | 'free' | 'late_fee' | 'no_show' | 'no_payment';
  refundAmount: number;
}

export const getCancellationPolicy = async () => {
  try {
    const { data, error } = await supabase.rpc('get_cancellation_policy').maybeSingle();

    if (error) throw error;
    return {
      data: data as { free_cancellation_window_hours: number; cancellation_fee: number } | null,
      error: null,
    };
  } catch (error) {
    console.error('Get cancellation policy error:', error);
    return { data: null, error };
  }
};

// Client-side preview only, mirroring the tier logic cancel-trip's Edge
// Function computes authoritatively server-side - used to show an accurate
// warning in the cancel confirmation dialog before the user commits. The
// actual refund is always recomputed/enforced server-side; this never
// moves money itself.
export function previewTripCancellation(params: {
  departureTime: string | null;
  finalPrice: number;
  isDriver: boolean;
  policy: { free_cancellation_window_hours: number; cancellation_fee: number } | null;
}): { tier: 'driver_cancel' | 'free' | 'late_fee' | 'no_show'; refundAmount: number; message: string } {
  const { departureTime, finalPrice, isDriver, policy } = params;

  if (isDriver) {
    return {
      tier: 'driver_cancel',
      refundAmount: finalPrice,
      message: `The passenger will be fully refunded ($${finalPrice.toFixed(2)}), and this will count against your cancellation rate.`,
    };
  }

  const windowHours = policy?.free_cancellation_window_hours ?? 24;
  const fee = policy?.cancellation_fee ?? 0;
  const now = Date.now();
  const departure = departureTime ? new Date(departureTime).getTime() : now;
  const hoursUntilDeparture = (departure - now) / (1000 * 60 * 60);

  if (hoursUntilDeparture > windowHours) {
    return {
      tier: 'free',
      refundAmount: finalPrice,
      message: `Free cancellation — you'll be refunded the full $${finalPrice.toFixed(2)}.`,
    };
  }
  if (now < departure) {
    const refund = Math.max(finalPrice - fee, 0);
    return {
      tier: 'late_fee',
      refundAmount: refund,
      message: `This is a late cancellation. A $${fee.toFixed(2)} fee applies — you'll be refunded $${refund.toFixed(2)}.`,
    };
  }
  return {
    tier: 'no_show',
    refundAmount: 0,
    message: 'This trip has already departed — no refund will be issued.',
  };
}
