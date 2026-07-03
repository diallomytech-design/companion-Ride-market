import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Database Types
export interface User {
  id: string;
  email: string;
  phone: string;
  first_name: string;
  last_name: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface RidePreferences {
  id: string;
  user_id: string;
  music_preference: 'off' | 'soft' | 'normal' | 'loud';
  temperature_preference: 'cold' | 'normal' | 'warm';
  conversation_level: 'quiet' | 'normal' | 'chatty';
  window_preference: 'closed' | 'slightly_open' | 'open';
  route_preference: 'fastest' | 'scenic';
  smoking_policy: 'no_smoking' | 'ok_if_outside' | 'ok_anytime';
  pet_friendly: boolean;
  food_and_drinks: boolean;
  alongside_other_passengers: boolean;
  created_at: string;
  updated_at: string;
}

export interface Driver {
  id: string;
  user_id: string;
  vehicle_type: string;
  license_plate: string;
  car_image_url: string | null;
  rating: number;
  total_trips: number;
  years_active: number;
  acceptance_rate: number;
  cancellation_rate: number;
  completion_rate: number;
  verified: boolean;
  background_checked: boolean;
  insurance_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface Ride {
  id: string;
  driver_id: string;
  from_location: string;
  to_location: string;
  departure_time: string;
  arrival_time: string;
  distance: number;
  duration: number;
  base_price: number;
  price_per_seat: number;
  seats_available: number;
  comfort_level: 'economy' | 'comfort' | 'premium';
  amenities: string[];
  stops: number;
  created_at: string;
  updated_at: string;
}

export interface Trip {
  id: string;
  passenger_id: string;
  driver_id: string;
  ride_id: string;
  from_location: string;
  to_location: string;
  departure_time: string;
  arrival_time: string;
  final_price: number;
  status: 'pending' | 'confirmed' | 'ongoing' | 'completed' | 'cancelled';
  rating: number | null;
  review: string | null;
  expense_category: 'personal' | 'business' | 'other';
  created_at: string;
  updated_at: string;
}

export interface DriverReview {
  id: string;
  driver_id: string;
  passenger_id: string;
  trip_id: string;
  rating: number;
  text: string;
  created_at: string;
}

export interface RideOffer {
  id: string;
  ride_id: string;
  passenger_id: string;
  driver_id: string;
  offered_price: number;
  seats_requested: number;
  message: string | null;
  status: 'pending' | 'accepted' | 'declined' | 'expired' | 'cancelled';
  trip_id: string | null;
  responded_at: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

// Helper Functions
export const signUp = async (email: string, password: string, firstName: string, lastName: string, phone: string) => {
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          first_name: firstName,
          last_name: lastName,
          phone,
        },
      },
    });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('SignUp error:', error);
    return { data: null, error };
  }
};

export const signIn = async (email: string, password: string) => {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('SignIn error:', error);
    return { data: null, error };
  }
};

export const signOut = async () => {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    return { error: null };
  } catch (error) {
    console.error('SignOut error:', error);
    return { error };
  }
};

export const getCurrentUser = async () => {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    return { user, error: null };
  } catch (error) {
    console.error('Get current user error:', error);
    return { user: null, error };
  }
};

export const getUserProfile = async (userId: string) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Get user profile error:', error);
    return { data: null, error };
  }
};

export const updateUserProfile = async (userId: string, updates: Partial<User>) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Update user profile error:', error);
    return { data: null, error };
  }
};

export const getRidePreferences = async (userId: string) => {
  try {
    const { data, error } = await supabase
      .from('ride_preferences')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows returned
    return { data, error: null };
  } catch (error) {
    console.error('Get ride preferences error:', error);
    return { data: null, error };
  }
};

export const updateRidePreferences = async (userId: string, preferences: Partial<RidePreferences>) => {
  try {
    const { data, error } = await supabase
      .from('ride_preferences')
      .upsert({ user_id: userId, ...preferences }, { onConflict: 'user_id' })
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Update ride preferences error:', error);
    return { data: null, error };
  }
};

export const searchRides = async (from: string, to: string) => {
  try {
    const { data, error } = await supabase
      .from('rides')
      .select(`
        *,
        driver:drivers(*)
      `)
      .eq('from_location', from)
      .eq('to_location', to)
      .gt('seats_available', 0)
      .order('departure_time', { ascending: true });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Search rides error:', error);
    return { data: null, error };
  }
};

export const getDriverProfile = async (driverId: string) => {
  try {
    const { data, error } = await supabase
      .from('drivers')
      .select(`
        *,
        user:users(*),
        reviews:driver_reviews(*)
      `)
      .eq('id', driverId)
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Get driver profile error:', error);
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

export const createRideOffer = async (rideId: string, offeredPrice: number, seatsRequested: number = 1, message: string | null = null) => {
  try {
    const { data, error } = await supabase
      .from('ride_offers')
      .insert([{
        ride_id: rideId,
        offered_price: offeredPrice,
        seats_requested: seatsRequested,
        message,
      }])
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Create ride offer error:', error);
    return { data: null, error };
  }
};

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

export const getDriverIncomingOffers = async (driverId: string) => {
  try {
    const { data, error } = await supabase
      .from('ride_offers')
      .select(`
        *,
        ride:rides(*),
        passenger:users(*)
      `)
      .eq('driver_id', driverId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Get driver incoming offers error:', error);
    return { data: null, error };
  }
};

export const declineRideOffer = async (offerId: string) => {
  try {
    const { data, error } = await supabase
      .from('ride_offers')
      .update({ status: 'declined', responded_at: new Date().toISOString() })
      .eq('id', offerId)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Decline ride offer error:', error);
    return { data: null, error };
  }
};

export const cancelRideOffer = async (offerId: string) => {
  try {
    const { data, error } = await supabase
      .from('ride_offers')
      .update({ status: 'cancelled', updated_at: new Date().toISOString() })
      .eq('id', offerId)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Cancel ride offer error:', error);
    return { data: null, error };
  }
};

export const acceptRideOffer = async (offerId: string) => {
  try {
    const { data, error } = await supabase
      .rpc('accept_ride_offer', { p_offer_id: offerId });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Accept ride offer error:', error);
    return { data: null, error };
  }
};

export const uploadProfilePicture = async (userId: string, fileUri: string) => {
  try {
    const fileName = `${userId}-${Date.now()}.jpg`;
    const fileData = await fetch(fileUri);
    const blob = await fileData.blob();

    const { error: uploadError } = await supabase.storage
      .from('profile-pictures')
      .upload(fileName, blob, { upsert: true });

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from('profile-pictures')
      .getPublicUrl(fileName);

    const { data, error } = await supabase
      .from('users')
      .update({ avatar_url: publicUrl })
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null, avatarUrl: publicUrl };
  } catch (error) {
    console.error('Upload profile picture error:', error);
    return { data: null, error, avatarUrl: null };
  }
};
