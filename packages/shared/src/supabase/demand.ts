import { supabase } from './client';

// City-level ride-request demand for the driver app's "Hot Cities Right
// Now" card, scoped to the app's three launch markets (NJ, NY, and
// Philadelphia specifically) and windowed to the last 14 days by the RPC
// itself. Not per-driver data - every driver sees the same counts - so the
// RPC needs no auth.uid() scoping, just GRANT EXECUTE TO authenticated (see
// 20240727000001_driver_city_demand_rpc.sql).
export interface CityDemand {
  city: string;
  state: string;
  request_count: number;
}

export const getCityDemand = async () => {
  try {
    const { data, error } = await supabase.rpc('get_driver_city_demand');

    if (error) throw error;
    return { data: (data as CityDemand[] | null) ?? [], error: null };
  } catch (error) {
    console.error('Get city demand error:', error);
    return { data: null, error };
  }
};
