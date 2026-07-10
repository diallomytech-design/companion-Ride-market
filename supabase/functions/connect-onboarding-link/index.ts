// Supabase Edge Function: connect-onboarding-link
//
// Driver-only. Creates a Stripe Connect Express account for the driver if
// they don't have one yet, then always creates and returns a fresh Account
// Link — this naturally covers "resume incomplete onboarding" for an
// existing-but-not-yet-enabled account too, no separate code path needed.
//
// return_url/refresh_url point at payout-return-page (a plain https page
// this project serves) rather than a custom app URL scheme — Stripe's
// Account Links API rejects non-http(s) URLs outright (confirmed via a real
// "Not a valid URL" error), and this app has no domain of its own for a true
// universal-link handoff. The client opens the whole flow in a plain in-app
// browser (WebBrowser.openBrowserAsync, not an auth session) and re-checks
// real status via get-payout-status once the driver taps "Done" to close it
// — it never tries to parse the return URL for a success/failure signal.
//
// Deploy with:
//   supabase functions deploy connect-onboarding-link
//
// Invoke from the client with supabase-js:
//   const { data, error } = await supabase.functions.invoke('connect-onboarding-link');

import { createClient } from 'jsr:@supabase/supabase-js@2';
import Stripe from 'npm:stripe@^17.0.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
  apiVersion: '2024-06-20',
  httpClient: Stripe.createFetchHttpClient(),
});

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed. Use POST.' }, 405);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return jsonResponse({ error: 'Missing Authorization header.' }, 401);
  }
  const jwt = authHeader.replace(/^Bearer\s+/i, '');

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const returnUrl = `${supabaseUrl}/functions/v1/payout-return-page`;

  const authClient = createClient(supabaseUrl, serviceRoleKey);
  const {
    data: { user },
    error: userError,
  } = await authClient.auth.getUser(jwt);

  if (userError || !user) {
    return jsonResponse({ error: 'Invalid or expired session. Please sign in again.' }, 401);
  }

  const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: driver, error: driverError } = await serviceClient
    .from('drivers')
    .select('id, stripe_account_id')
    .eq('user_id', user.id)
    .maybeSingle();

  if (driverError) {
    console.error('Failed to look up driver profile:', driverError);
    return jsonResponse({ error: 'Failed to look up driver profile.' }, 500);
  }
  if (!driver) {
    return jsonResponse({ error: 'No driver profile found for this account.' }, 404);
  }

  let stripeAccountId = driver.stripe_account_id as string | null;
  try {
    if (!stripeAccountId) {
      const account = await stripe.accounts.create({
        type: 'express',
        email: user.email,
        capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
        business_type: 'individual',
      });
      stripeAccountId = account.id;
      await serviceClient.from('drivers').update({ stripe_account_id: stripeAccountId }).eq('id', driver.id);
    }

    const accountLink = await stripe.accountLinks.create({
      account: stripeAccountId,
      refresh_url: returnUrl,
      return_url: returnUrl,
      type: 'account_onboarding',
    });

    return jsonResponse({ data: { url: accountLink.url } }, 200);
  } catch (stripeError: any) {
    console.error('Stripe onboarding link error:', stripeError, 'returnUrl:', returnUrl);
    return jsonResponse({ error: 'Failed to create onboarding link.' }, 500);
  }
});
