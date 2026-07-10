import { requireAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { logAdminAction } from '@/lib/adminAudit';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const { serviceClient } = await requireAdmin();

    const { data, error } = await serviceClient
      .from('promotions')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    return NextResponse.json(data || []);
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Promotions error:', error);
    return NextResponse.json({ error: 'Failed to fetch promotions' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { serviceClient, user } = await requireAdmin();
    const body = await request.json();
    const { code, title, type, discount_kind, discount_value, usage_limit, audience } = body;

    if (!code || !title || !type || !discount_kind || !discount_value) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const { data, error } = await serviceClient
      .from('promotions')
      .insert({
        code: code.toUpperCase(),
        title,
        type,
        discount_kind,
        discount_value,
        usage_limit: usage_limit || null,
        audience: audience || 'all',
      })
      .select()
      .single();

    if (error) throw error;

    await logAdminAction(serviceClient, user.id, 'create_promotion', 'promotion', data.id, { code: data.code });

    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Create promotion error:', error);
    return NextResponse.json({ error: 'Failed to create promotion' }, { status: 500 });
  }
}
