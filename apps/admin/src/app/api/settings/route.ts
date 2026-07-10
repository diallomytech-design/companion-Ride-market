import { requireAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { logAdminAction } from '@/lib/adminAudit';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const { serviceClient } = await requireAdmin();

    const { data, error } = await serviceClient.from('platform_settings').select('*').eq('id', 1).single();

    if (error) throw error;

    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Settings error:', error);
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { serviceClient, user } = await requireAdmin();
    const body = await request.json();
    const {
      platform_fee_pct,
      min_ride_price,
      max_ride_price,
      free_cancellation_window_hours,
      cancellation_fee,
      support_email,
      terms_url,
      privacy_url,
      maintenance_mode,
    } = body;

    const { data, error } = await serviceClient
      .from('platform_settings')
      .update({
        platform_fee_pct,
        min_ride_price,
        max_ride_price,
        free_cancellation_window_hours,
        cancellation_fee,
        support_email,
        terms_url,
        privacy_url,
        maintenance_mode,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1)
      .select()
      .single();

    if (error) throw error;

    await logAdminAction(serviceClient, user.id, 'update_platform_settings', 'platform_settings', '1', body);

    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Update settings error:', error);
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 });
  }
}
