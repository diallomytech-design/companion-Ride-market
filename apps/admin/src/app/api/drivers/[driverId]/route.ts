import { createServiceRoleSupabase } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  _request: NextRequest,
  { params }: { params: { driverId: string } }
) {
  try {
    const driverId = params.driverId;
    console.log('[API] GET /api/drivers/[driverId] called with driverId:', driverId);

    const supabase = createServiceRoleSupabase();
    console.log('[API] Querying drivers table with driverId:', driverId);

    const { data: driver, error } = await supabase
      .from('drivers')
      .select('*, users(id, email, first_name, last_name)')
      .eq('id', driverId)
      .single();

    console.log('[API] Query result - error:', error, 'driver:', driver);

    if (error || !driver) {
      console.error('[API] Driver not found - error:', error);
      return NextResponse.json(
        { error: 'Driver not found', details: error?.message },
        { status: 404 }
      );
    }

    console.log('[API] Successfully returning driver:', driver.id);
    return NextResponse.json(driver);
  } catch (error) {
    console.error('[API] Driver detail error:', error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: 'Internal server error', details: errorMessage },
      { status: 500 }
    );
  }
}
