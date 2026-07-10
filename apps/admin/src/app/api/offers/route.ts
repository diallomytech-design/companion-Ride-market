import { requireAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const { serviceClient: supabase } = await requireAdmin();

    const { data, error } = await supabase
      .from('ride_offers')
      .select(
        'id, offered_price, seats_requested, status, created_at, responded_at, rides(from_location, to_location), users(first_name, last_name), drivers(users(first_name, last_name))'
      )
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) throw error;

    return NextResponse.json(data || []);
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Offers error:', error);
    return NextResponse.json({ error: 'Failed to fetch offers' }, { status: 500 });
  }
}
