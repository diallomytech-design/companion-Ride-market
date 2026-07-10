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

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  try {
    const { serviceClient, user } = await requireAdmin();
    const parsed = parseCompositeId(decodeURIComponent(params.id));
    if (!parsed) return NextResponse.json({ error: 'Invalid review id' }, { status: 400 });

    const { error } = await serviceClient.from(parsed.table).delete().eq('id', parsed.rowId);

    if (error) throw error;

    await logAdminAction(serviceClient, user.id, 'delete_review', parsed.table, parsed.rowId);

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Delete review error:', error);
    return NextResponse.json({ error: 'Failed to delete review' }, { status: 500 });
  }
}
