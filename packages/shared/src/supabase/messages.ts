import { supabase } from './client';
import { extractFunctionErrorMessage } from './functionError';

// Sending is routed through an Edge Function (service_role) rather than a
// direct table insert: `messages.passenger_id`/`driver_user_id` must always
// be the real trip participants (RLS on `messages` trusts them completely,
// to avoid the same "subquery into a broken `trips` policy" problem
// documented in the get-driver-trips/get-trips-for-ride functions), so only
// a server-side check can be allowed to set them. INSERT is revoked from
// authenticated/anon at the DB level - this is the only way to create a row.
export const sendMessage = async (tripId: string, body: string) => {
  try {
    const { data, error: fnError } = await supabase.functions.invoke('send-message', {
      body: { tripId, body },
    });
    if (fnError) {
      const message = await extractFunctionErrorMessage(fnError, 'errors.sendMessage');
      throw new Error(message);
    }
    return { data: data?.data, error: null };
  } catch (error) {
    console.error('Send message error:', error);
    return { data: null, error };
  }
};

// Full thread for a trip, oldest first. Safe as a direct query for both
// driver and passenger callers - `messages` RLS is a flat check against the
// denormalized passenger_id/driver_user_id columns, so it never inherits
// the broken `trips` RLS the way a naive join would.
// Messages an admin has soft-deleted (moderation, never a hard delete - see
// supabase/migrations/20240718000001_message_moderation_and_post_trip_window.sql)
// have their real body redacted here, in one place, so every caller (both
// apps' Chat/Conversation screens) shows the same placeholder automatically
// with no changes needed on their end.
export const getMessages = async (tripId: string) => {
  try {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('trip_id', tripId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    const redacted = (data || []).map((message: any) =>
      message.deleted_at ? { ...message, body: 'This message was removed by a moderator.' } : message
    );
    return { data: redacted, error: null };
  } catch (error) {
    console.error('Get messages error:', error);
    return { data: null, error };
  }
};

// One row per conversation (trip), already deduped to the latest message —
// computed server-side by the get_conversation_summaries() Postgres function
// instead of pulling every message the user ever sent/received and reducing
// to "last message per trip" client-side. SECURITY DEFINER on the DB side,
// scoped internally to auth.uid() (see the migration for why) — this
// function intentionally takes no userId parameter, there's nothing for a
// caller to spoof.
export const getConversations = async () => {
  try {
    const { data, error } = await supabase.rpc('get_conversation_summaries');

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Get conversations error:', error);
    return { data: null, error };
  }
};

// Live-refreshes the OTHER participant's name/avatar for a specific trip's
// chat thread. A direct `users` SELECT (getUserProfile) only works for the
// caller's own row, or for a driver's row (drivers have a public RLS
// policy) - it silently returns 0 rows when a driver looks up a passenger,
// since passenger rows are self-only. This RPC is SECURITY DEFINER and
// scoped internally to auth.uid(), returning only the requesting trip's
// other participant - see the migration for the full explanation.
export interface TripParticipantProfile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
}

export const getTripParticipantProfile = async (tripId: string) => {
  try {
    const { data, error } = await supabase
      .rpc('get_trip_participant_profile', { p_trip_id: tripId })
      .maybeSingle();

    if (error) throw error;
    return { data: data as TripParticipantProfile | null, error: null };
  } catch (error) {
    console.error('Get trip participant profile error:', error);
    return { data: null, error };
  }
};

export const markMessagesRead = async (tripId: string, userId: string) => {
  try {
    const { error } = await supabase
      .from('messages')
      .update({ read_at: new Date().toISOString() })
      .eq('trip_id', tripId)
      .is('read_at', null)
      .neq('sender_id', userId);

    if (error) throw error;
    return { error: null };
  } catch (error) {
    console.error('Mark messages read error:', error);
    return { error };
  }
};
