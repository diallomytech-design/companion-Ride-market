import { requireAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { logAdminAction } from '@/lib/adminAudit';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
const ALLOWED_TABLES = ['driver_reviews', 'passenger_reviews'] as const;

function parseCompositeId(id: string) {
  const [table, rowId] = id.split(':');
  if (!ALLOWED_TABLES.includes(table as (typeof ALLOWED_TABLES)[number])) return null;
  return { table: table as (typeof ALLOWED_TABLES)[number], rowId };
}

export async function POST(_request: Request, { params }: { params: { id: string } }) {
  try {
    const { serviceClient, user } = await requireAdmin();
    const parsed = parseCompositeId(decodeURIComponent(params.id));
    if (!parsed) return NextResponse.json({ error: 'Invalid review id' }, { status: 400 });

    const { data: current, error: fetchError } = await serviceClient
      .from(parsed.table)
      .select('status')
      .eq('id', parsed.rowId)
      .single();

    if (fetchError) throw fetchError;

    const newStatus = current.status === 'flagged' ? 'active' : 'flagged';
    const { data, error } = await serviceClient
      .from(parsed.table)
      .update({ status: newStatus })
      .eq('id', parsed.rowId)
      .select()
      .single();

    if (error) throw error;

    await logAdminAction(serviceClient, user.id, 'flag_review', parsed.table, parsed.rowId, { newStatus });

    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Flag review error:', error);
    return NextResponse.json({ error: 'Failed to update review' }, { status: 500 });
  }
}
