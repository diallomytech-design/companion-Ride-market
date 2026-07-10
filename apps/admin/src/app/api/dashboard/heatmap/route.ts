import { requireAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { CITY_CENTROIDS } from '@/lib/cityCentroids';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

interface HeatmapRow {
  city: string;
  state: string;
  request_count: number;
}

export async function GET(request: Request) {
  try {
    const { serviceClient } = await requireAdmin();

    const { searchParams } = new URL(request.url);
    const hourParam = searchParams.get('hour');
    const hour = hourParam !== null && hourParam !== '' ? Number(hourParam) : null;
    if (hour !== null && (!Number.isInteger(hour) || hour < 0 || hour > 23)) {
      return NextResponse.json({ error: 'Invalid hour' }, { status: 400 });
    }

    const { data, error } = await serviceClient.rpc('admin_ride_request_heatmap', { p_hour: hour });

    if (error) throw error;

    const points = ((data ?? []) as HeatmapRow[])
      .map((row) => {
        const centroid = CITY_CENTROIDS[`${row.city}|${row.state}`];
        if (!centroid) {
          console.warn(`No centroid for "${row.city}, ${row.state}" — dropping from heatmap`);
          return null;
        }
        return { city: row.city, state: row.state, lat: centroid.lat, lng: centroid.lng, count: row.request_count };
      })
      .filter((point): point is NonNullable<typeof point> => point !== null);

    return NextResponse.json({ points });
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Heatmap error:', error);
    return NextResponse.json({ error: 'Failed to fetch heatmap data' }, { status: 500 });
  }
}
