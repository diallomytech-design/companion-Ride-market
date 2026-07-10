import { requireAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { logAdminAction } from '@/lib/adminAudit';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
const REPORT_TYPES = ['revenue', 'drivers', 'passengers', 'trips', 'bookings', 'commissions'] as const;
type ReportType = (typeof REPORT_TYPES)[number];

function fullName(person: { first_name?: string | null; last_name?: string | null } | null | undefined): string {
  if (!person || (!person.first_name && !person.last_name)) return '';
  return `${person.first_name || ''} ${person.last_name || ''}`.trim();
}

export async function GET(_request: Request, { params }: { params: { type: string } }) {
  try {
    const { serviceClient: supabase, user } = await requireAdmin();

    if (!REPORT_TYPES.includes(params.type as ReportType)) {
      return NextResponse.json({ error: 'Unknown report type' }, { status: 400 });
    }
    const type = params.type as ReportType;

    let rows: unknown[] = [];

    if (type === 'revenue' || type === 'commissions') {
      const { data, error } = await supabase
        .from('payments')
        .select('id, amount, status, stripe_payment_intent_id, created_at, users(first_name, last_name, email)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      rows = (data || []).map((p: any) => ({
        payment_id: p.id,
        passenger: fullName(p.users),
        email: p.users?.email || '',
        amount: p.amount,
        commission: type === 'commissions' ? Number((p.amount * 0.15).toFixed(2)) : undefined,
        status: p.status,
        date: p.created_at,
      }));
    } else if (type === 'drivers') {
      const { data, error } = await supabase
        .from('drivers')
        .select('id, vehicle_type, license_plate, rating, total_trips, verified, users(first_name, last_name, email)');
      if (error) throw error;
      rows = (data || []).map((d: any) => ({
        driver_id: d.id,
        name: fullName(d.users),
        email: d.users?.email || '',
        vehicle: d.vehicle_type,
        plate: d.license_plate,
        rating: d.rating,
        trips: d.total_trips,
        verified: d.verified,
      }));
    } else if (type === 'passengers') {
      const { data, error } = await supabase.from('users').select('id, first_name, last_name, email, created_at');
      if (error) throw error;
      rows = (data || []).map((u) => ({
        user_id: u.id,
        name: fullName(u),
        email: u.email,
        joined: u.created_at,
      }));
    } else if (type === 'trips') {
      const { data, error } = await supabase
        .from('trips')
        .select('id, from_location, to_location, status, final_price, departure_time, rating')
        .order('departure_time', { ascending: false });
      if (error) throw error;
      rows = data || [];
    } else if (type === 'bookings') {
      const { data, error } = await supabase
        .from('ride_offers')
        .select('id, offered_price, seats_requested, status, created_at, responded_at')
        .order('created_at', { ascending: false });
      if (error) throw error;
      rows = data || [];
    }

    await logAdminAction(supabase, user.id, 'export_report', 'report', params.type, { rowCount: rows.length });

    return NextResponse.json(rows);
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Report error:', error);
    return NextResponse.json({ error: 'Failed to generate report' }, { status: 500 });
  }
}
