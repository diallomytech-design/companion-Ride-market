// Supabase Edge Function: get-payout-status
//
// Driver-only. Reports what a driver is owed and whether they're set up to
// receive it. availableBalance is always computed (via
// get_driver_available_balance, service_role only) regardless of whether a
// Stripe Connect account exists yet, so a driver can see what they're owed
// before ever onboarding. payoutsEnabled is checked live against Stripe
// (accounts.retrieve) rather than cached, since Connect account requirements
// can change without any webhook we're listening for.
//
// Deploy with:
//   supabase functions deploy get-payout-status
//
// Invoke from the client with supabase-js:
//   const { data, error } = await supabase.functions.invoke('get-payout-status');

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

  const { data: availableBalance, error: balanceError } = await serviceClient.rpc(
    'get_driver_available_balance',
    { p_driver_id: driver.id }
  );

  if (balanceError) {
    console.error('Failed to compute available balance:', balanceError);
    return jsonResponse({ error: 'Failed to compute available balance.' }, 500);
  }

  let payoutsEnabled = false;
  const hasAccount = !!driver.stripe_account_id;
  if (hasAccount) {
    try {
      const account = await stripe.accounts.retrieve(driver.stripe_account_id);
      payoutsEnabled = !!account.payouts_enabled;
    } catch (stripeError: any) {
      console.error('Stripe error checking payout status:', stripeError);
      return jsonResponse({ error: 'Failed to check payout status.' }, 500);
    }
  }

  return jsonResponse(
    { data: { hasAccount, payoutsEnabled, availableBalance: Number(availableBalance) } },
    200
  );
});
