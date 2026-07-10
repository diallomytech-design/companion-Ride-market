// Supabase Edge Function: delete-expired-trip-recordings
//
// Scheduled retention job (see the pg_cron schedule set up in
// 20240731000002_trip_recording_retention_cron.sql) - not meant to be
// called by end users at all, only by the cron schedule itself. Auth uses a
// dedicated CRON_INVOCATION_SECRET (set via `supabase secrets set`, stored
// separately in Supabase Vault for the cron job to attach as its bearer
// token) rather than the platform's own SUPABASE_SERVICE_ROLE_KEY - that key
// rotates outside this project's control, and reusing an all-powerful
// key for one narrow "is this really our cron job" check is more access
// than this check needs anyway. Deletes both halves of "delete": the
// trip_recordings row AND the actual bytes in the trip-recordings storage
// bucket (storage.objects row deletion via SQL alone does not necessarily
// free the underlying object, so this uses the real Storage client, same
// one already proven for signed-URL generation elsewhere in this project).
//
// Selects WHERE status='stored' AND expires_at < now() AND
// released_report_id IS NULL - the exclusion clause. Anything tied to an
// open safety report (file-trip-safety-report sets released_report_id) is
// never auto-deleted, regardless of how old it is.
//
// Processes in bounded batches so a large backlog doesn't time out a single
// invocation - a fresh cron run the next day picks up any remainder.
//
// Deploy with:
//   supabase functions deploy delete-expired-trip-recordings --no-verify-jwt
// (--no-verify-jwt because the caller is the cron schedule, not an end-user
// session - this function does its own bearer-token check against
// CRON_INVOCATION_SECRET below instead of Supabase's default end-user JWT
// check.)

import { createClient } from 'jsr:@supabase/supabase-js@2';

const BATCH_SIZE = 200;

function jsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  const cronSecret = Deno.env.get('CRON_INVOCATION_SECRET');

  // Not an end-user endpoint - only the cron schedule (or an operator) with
  // the dedicated invocation secret may call this, checked directly rather
  // than via auth.getUser() (there is no end-user session here at all).
  const authHeader = req.headers.get('Authorization') ?? '';
  const providedToken = authHeader.replace(/^Bearer\s+/i, '');
  if (!cronSecret || providedToken !== cronSecret) {
    return jsonResponse({ error: 'Unauthorized.' }, 401);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: expired, error: selectError } = await serviceClient
    .from('trip_recordings')
    .select('id, storage_path')
    .eq('status', 'stored')
    .lt('expires_at', new Date().toISOString())
    .is('released_report_id', null)
    .limit(BATCH_SIZE);

  if (selectError) {
    console.error('Failed to select expired recordings:', selectError);
    return jsonResponse({ error: 'Failed to select expired recordings.' }, 500);
  }

  if (!expired || expired.length === 0) {
    return jsonResponse({ data: { deletedCount: 0 } }, 200);
  }

  const paths = expired.map((r) => r.storage_path);
  const { error: removeError } = await serviceClient.storage.from('trip-recordings').remove(paths);
  if (removeError) {
    // If storage removal fails, don't mark the rows deleted - a future run
    // will retry both the storage removal and the row update together.
    console.error('Failed to remove recording files from storage:', removeError);
    return jsonResponse({ error: 'Failed to remove recording files.' }, 500);
  }

  const ids = expired.map((r) => r.id);
  const { error: updateError } = await serviceClient
    .from('trip_recordings')
    .update({ status: 'deleted', deleted_at: new Date().toISOString() })
    .in('id', ids);

  if (updateError) {
    console.error('Failed to mark recordings deleted after storage removal:', updateError);
    return jsonResponse({ error: 'Failed to update recording status.' }, 500);
  }

  return jsonResponse({ data: { deletedCount: ids.length } }, 200);
});
