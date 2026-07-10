import { requireAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export async function GET(
  _request: NextRequest,
  { params }: { params: { driverId: string } }
) {
  try {
    const { serviceClient } = await requireAdmin();
    const driverId = params.driverId;

    const { data: driver, error } = await serviceClient
      .from('drivers')
      .select('id, user_id, vehicle_type, license_plate, verified, users(first_name, last_name, email)')
      .eq('id', driverId)
      .single();

    if (error || !driver) {
      return NextResponse.json({ error: 'Driver not found' }, { status: 404 });
    }

    return NextResponse.json(driver);
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Driver detail error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
