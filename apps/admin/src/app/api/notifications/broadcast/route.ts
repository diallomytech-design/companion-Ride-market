import { requireAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { logAdminAction } from '@/lib/adminAudit';
import { sendBulkPush } from '@/lib/expoPush';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
type Audience = 'all' | 'drivers' | 'passengers' | 'new_users';

export async function POST(request: Request) {
  try {
    const { serviceClient: supabase, user } = await requireAdmin();
    const body = await request.json();
    const { audience, title, message } = body as { audience: Audience; title: string; message: string };

    if (!title || !message) {
      return NextResponse.json({ error: 'Title and message are required' }, { status: 400 });
    }

    let driverUserIds: string[] = [];
    if (audience === 'drivers' || audience === 'passengers') {
      const { data: driverRows, error: driverError } = await supabase.from('drivers').select('user_id');
      if (driverError) throw driverError;
      driverUserIds = (driverRows || []).map((d) => d.user_id);
    }

    const applyAudienceFilter = (query: any) => {
      if (audience === 'drivers') return query.in('id', driverUserIds.length ? driverUserIds : ['00000000-0000-0000-0000-000000000000']);
      if (audience === 'passengers') return driverUserIds.length ? query.not('id', 'in', `(${driverUserIds.join(',')})`) : query;
      if (audience === 'new_users') {
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
        return query.gte('created_at', thirtyDaysAgo);
      }
      return query;
    };

    const [tokenRes, countRes] = await Promise.all([
      applyAudienceFilter(supabase.from('users').select('id, expo_push_token').not('expo_push_token', 'is', null)),
      applyAudienceFilter(supabase.from('users').select('id', { count: 'exact', head: true })),
    ]);

    if (tokenRes.error) throw tokenRes.error;
    if (countRes.error) throw countRes.error;

    const totalTargeted = countRes.count || 0;
    const tokens = (tokenRes.data || []).map((u: any) => u.expo_push_token).filter((t: string): t is string => !!t);

    const { sent, failed } = await sendBulkPush(tokens, title, message);

    await logAdminAction(supabase, user.id, 'broadcast_notification', 'audience', audience, { title, totalTargeted, sent, failed });

    return NextResponse.json({
      totalTargeted,
      withToken: tokens.length,
      withoutToken: Math.max(totalTargeted - tokens.length, 0),
      sent,
      failed,
    });
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Broadcast notification error:', error);
    return NextResponse.json({ error: 'Failed to send notification' }, { status: 500 });
  }
}
