import { requireAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest) {
  try {
    const { serviceClient: supabase } = await requireAdmin();
    const tripId = request.nextUrl.searchParams.get('tripId');

    if (tripId) {
      const [{ data: trip, error: tripError }, { data: messages, error: messagesError }] = await Promise.all([
        supabase
          .from('trips')
          .select('id, from_location, to_location, users(first_name, last_name), drivers(users(first_name, last_name))')
          .eq('id', tripId)
          .single(),
        supabase
          .from('messages')
          .select('id, sender_id, body, created_at, deleted_at')
          .eq('trip_id', tripId)
          .order('created_at', { ascending: true }),
      ]);

      if (tripError) throw tripError;
      if (messagesError) throw messagesError;

      return NextResponse.json({ trip, messages: messages || [] });
    }

    const { data, error } = await supabase.rpc('admin_conversation_summaries');

    if (error) throw error;

    const conversations = (data || []).map((row: any) => ({
      id: row.trip_id,
      from_location: row.from_location,
      to_location: row.to_location,
      users: { first_name: row.passenger_first_name, last_name: row.passenger_last_name },
      drivers: { users: { first_name: row.driver_first_name, last_name: row.driver_last_name } },
      messageCount: row.message_count,
      lastMessageBody: row.last_message_body,
      lastMessageAt: row.last_message_created_at,
    }));

    return NextResponse.json(conversations);
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Messages error:', error);
    return NextResponse.json({ error: 'Failed to fetch messages' }, { status: 500 });
  }
}
