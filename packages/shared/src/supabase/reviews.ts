import { supabase } from './client';

// Passenger rating a driver after a completed trip - writes trips.rating/
// review AND inserts into driver_reviews (recomputing drivers.rating),
// atomically inside rate_driver_as_passenger (SECURITY DEFINER, scoped to
// auth.uid() internally - see supabase/migrations/20240721000001_two_way_ratings.sql).
export const rateDriverAsPassenger = async (tripId: string, rating: number, review: string) => {
  try {
    const { data, error } = await supabase.rpc('rate_driver_as_passenger', {
      p_trip_id: tripId,
      p_rating: rating,
      p_review: review,
    });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Rate driver error:', error);
    return { data: null, error };
  }
};

// Driver rating a passenger after a completed trip - writes trips.
// passenger_rating/passenger_review AND inserts into passenger_reviews.
export const ratePassengerAsDriver = async (tripId: string, rating: number, review: string) => {
  try {
    const { data, error } = await supabase.rpc('rate_passenger_as_driver', {
      p_trip_id: tripId,
      p_rating: rating,
      p_review: review,
    });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Rate passenger error:', error);
    return { data: null, error };
  }
};
