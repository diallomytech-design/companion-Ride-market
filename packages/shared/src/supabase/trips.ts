import { supabase } from './client';
import type { TripStatus } from './types';

export const getUserTrips = async (userId: string) => {
  try {
    const { data, error } = await supabase
      .from('trips')
      .select(`
        *,
        driver:drivers(user:users(*)),
        ride:rides(*)
      `)
      .eq('passenger_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Get user trips error:', error);
    return { data: null, error };
  }
};

export const getDriverTrips = async (driverId: string) => {
  try {
    const { data, error } = await supabase
      .from('trips')
      .select(`
        *,
        passenger:users(*),
        ride:rides(*)
      `)
      .eq('driver_id', driverId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { data, error: null };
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
