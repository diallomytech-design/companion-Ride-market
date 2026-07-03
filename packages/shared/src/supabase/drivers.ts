import { supabase } from './client';
import type { Driver } from './types';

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

export const getDriverProfileByUserId = async (userId: string) => {
  try {
    const { data, error } = await supabase
      .from('drivers')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Get driver profile by user ID error:', error);
    return { data: null, error };
  }
};

export const createDriverProfile = async (userId: string, driverInfo: {
  vehicle_type: string;
  license_plate: string;
  car_image_url?: string | null;
  years_active?: number;
}) => {
  try {
    const { data, error } = await supabase
      .from('drivers')
      .insert([{
        user_id: userId,
        vehicle_type: driverInfo.vehicle_type,
        license_plate: driverInfo.license_plate,
        car_image_url: driverInfo.car_image_url || null,
        years_active: driverInfo.years_active || 0,
      }])
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Create driver profile error:', error);
    return { data: null, error };
  }
};

export const updateDriverVehicleInfo = async (driverId: string, updates: {
  vehicle_type?: string;
  license_plate?: string;
  car_image_url?: string | null;
  years_active?: number;
}) => {
  try {
    const { data, error } = await supabase
      .from('drivers')
      .update(updates)
      .eq('id', driverId)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Update driver vehicle info error:', error);
    return { data: null, error };
  }
};
