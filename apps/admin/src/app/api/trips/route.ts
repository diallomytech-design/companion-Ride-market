import { requireAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const { serviceClient } = await requireAdmin();

    const { data, error } = await serviceClient
      .from('trips')
      .select('id, reference_code, from_location, to_location, departure_time, arrival_time, status, final_price')
      .order('departure_time', { ascending: false })
      .limit(100);

    if (error) throw error;

    return NextResponse.json(data || []);
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Trips error:', error);
    return NextResponse.json({ error: 'Failed to fetch trips' }, { status: 500 });
  }
}
