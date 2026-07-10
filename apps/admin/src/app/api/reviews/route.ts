import { requireAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
function fullName(person: { first_name: string; last_name: string } | null | undefined): string {
  if (!person || (!person.first_name && !person.last_name)) return 'Unknown';
  return `${person.first_name || ''} ${person.last_name || ''}`.trim();
}

interface ReviewRow {
  id: string;
  rating: number;
  text: string | null;
  status: string;
  created_at: string;
  users: { first_name: string; last_name: string } | null;
  drivers: { users: { first_name: string; last_name: string } | null } | null;
}

export async function GET() {
  try {
    const { serviceClient: supabase } = await requireAdmin();

    const [{ data: driverReviewsRaw, error: driverError }, { data: passengerReviewsRaw, error: passengerError }] =
      await Promise.all([
        supabase
          .from('driver_reviews')
          .select('id, rating, text, status, created_at, users(first_name, last_name), drivers(users(first_name, last_name))')
          .order('created_at', { ascending: false })
          .limit(100),
        supabase
          .from('passenger_reviews')
          .select('id, rating, text, status, created_at, users(first_name, last_name), drivers(users(first_name, last_name))')
          .order('created_at', { ascending: false })
          .limit(100),
      ]);

    if (driverError) throw driverError;
    if (passengerError) throw passengerError;

    const driverReviews = (driverReviewsRaw || []) as unknown as ReviewRow[];
    const passengerReviews = (passengerReviewsRaw || []) as unknown as ReviewRow[];

    const fromDriverReviews = driverReviews.map((r) => ({
      id: `driver_reviews:${r.id}`,
      direction: 'passenger_to_driver' as const,
      fromName: fullName(r.users),
      fromRole: 'Passenger',
      toName: fullName(r.drivers?.users),
      toRole: 'Driver',
      rating: r.rating,
      text: r.text,
      status: r.status,
      created_at: r.created_at,
    }));

    const fromPassengerReviews = passengerReviews.map((r) => ({
      id: `passenger_reviews:${r.id}`,
      direction: 'driver_to_passenger' as const,
      fromName: fullName(r.drivers?.users),
      fromRole: 'Driver',
      toName: fullName(r.users),
      toRole: 'Passenger',
      rating: r.rating,
      text: r.text,
      status: r.status,
      created_at: r.created_at,
    }));

    const combined = [...fromDriverReviews, ...fromPassengerReviews].sort((a, b) =>
      a.created_at < b.created_at ? 1 : -1
    );

    return NextResponse.json(combined);
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Reviews error:', error);
    return NextResponse.json({ error: 'Failed to fetch reviews' }, { status: 500 });
  }
}
