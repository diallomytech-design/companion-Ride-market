import { requireAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const { serviceClient } = await requireAdmin();

    const { data, error } = await serviceClient
      .from('drivers')
      .select('id, user_id, vehicle_type, license_plate, rating, total_trips, verified, users(email, first_name, last_name)')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      console.error('Query error:', error);
      return NextResponse.json({ error: 'Failed to fetch drivers' }, { status: 500 });
    }

    const result = (data || []).map((driver: any) => ({
      id: driver.id,
      user_id: driver.user_id,
      email: driver.users?.email || 'Unknown',
      first_name: driver.users?.first_name || 'Unknown',
      last_name: driver.users?.last_name || '',
      vehicle_type: driver.vehicle_type,
      license_plate: driver.license_plate,
      rating: driver.rating,
      total_trips: driver.total_trips,
      verified: driver.verified,
    }));

    return NextResponse.json(result);
  } catch (error: any) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Drivers API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
