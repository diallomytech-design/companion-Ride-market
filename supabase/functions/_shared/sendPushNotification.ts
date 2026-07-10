// Shared helper, imported via relative path from individual Edge Functions
// (send-message, confirm-ride-offer, respond-ride-offer). Supabase bundles
// whatever local files are relatively-imported into each function's own
// deployment artifact at deploy time — there is nothing to deploy for this
// file on its own, and editing it later means redeploying every function
// that imports it to pick up the change.
//
// Must never throw: every call site here runs AFTER the real business
// transaction (message insert, offer creation, accept/decline+capture) has
// already succeeded, right before that success response is returned. A
// best-effort notification failing must never turn into the caller
// returning an error for an operation that actually succeeded.

export async function sendPushNotification(
  serviceClient: any,
  userId: string,
  title: string,
  body: string,
  data?: Record<string, unknown>
): Promise<void> {
  try {
    const { data: userRow } = await serviceClient
      .from('users')
      .select('expo_push_token')
      .eq('id', userId)
      .maybeSingle();

    if (!userRow?.expo_push_token) {
      return; // no token registered yet - normal, not an error
    }

    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        to: userRow.expo_push_token,
        title,
        body,
        data,
        sound: 'default',
      }),
    });
  } catch (err) {
    console.error('[sendPushNotification] failed:', err);
  }
}
