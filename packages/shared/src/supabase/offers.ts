import { supabase } from './client';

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
