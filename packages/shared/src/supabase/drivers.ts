import { supabase } from './client';
import type { Driver } from './types';

// Plain drivers-row select, no joins — every current caller (driver Home,
// Profile, EditProfile, PostRide screens) only ever reads columns on the
// `drivers` row itself (rating, total_trips, vehicle_type, etc.); none reads
// the joined user or reviews rows this used to fetch and discard.
export const getDriverProfile = async (driverId: string) => {
  try {
    const { data, error } = await supabase
      .from('drivers')
      .select('*')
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

// Combines what would otherwise be two sequential round trips (driver profile,
// then driver_documents keyed off the resulting driver id) into one — used on
// the sign-in/session-restore cold-start path where every extra round trip is
// directly felt as startup latency.
export const getDriverProfileWithDocuments = async (userId: string) => {
  try {
    const { data, error } = await supabase
      .from('drivers')
      .select('*, driver_documents(*)')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    if (!data) return { data: null, documents: null, error: null };

    const { driver_documents, ...driver } = data as typeof data & { driver_documents: unknown[] };
    return { data: driver, documents: driver_documents, error: null };
  } catch (error) {
    console.error('Get driver profile with documents error:', error);
    return { data: null, documents: null, error };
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
