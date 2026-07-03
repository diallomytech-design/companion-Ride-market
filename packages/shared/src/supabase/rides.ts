import { supabase } from './client';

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
    const { data, error } = await supabase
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
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Create ride error:', error);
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

export const cancelRide = async (rideId: string) => {
  try {
    const { data, error } = await supabase
      .from('rides')
      .update({ status: 'cancelled', updated_at: new Date().toISOString() })
      .eq('id', rideId)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Cancel ride error:', error);
    return { data: null, error };
  }
};
