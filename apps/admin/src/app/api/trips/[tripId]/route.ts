import { requireAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: { tripId: string } }) {
  try {
    const { serviceClient } = await requireAdmin();

    const { data: trip, error } = await serviceClient
      .from('trips')
      .select(`
        id, reference_code, from_location, to_location, departure_time, arrival_time, final_price,
        status, rating, review, cancelled_by, cancellation_reason, completed_at, created_at,
        users(first_name, last_name, email, avatar_url),
        drivers(vehicle_type, license_plate, rating, users(first_name, last_name, email, avatar_url))
      `)
      .eq('id', params.tripId)
      .maybeSingle();

    if (error) throw error;
    if (!trip) return NextResponse.json({ error: 'Trip not found' }, { status: 404 });

    return NextResponse.json(trip);
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Trip detail error:', error);
    return NextResponse.json({ error: 'Failed to fetch trip' }, { status: 500 });
  }
}
