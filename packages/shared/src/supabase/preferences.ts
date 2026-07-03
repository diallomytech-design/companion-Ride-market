import { supabase } from './client';
import type { RidePreferences } from './types';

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
