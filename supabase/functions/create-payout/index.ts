// Supabase Edge Function: create-payout
//
// Driver-only. The actual cashout action. Re-verifies payouts_enabled live
// against Stripe (never trust a cached flag for the money-movement step
// itself), then atomically claims the driver's full available balance via
// create_driver_payout (which serializes concurrent attempts with an
// advisory lock — see the migration comment), then transfers that amount to
// the driver's connected Stripe account.
//
// A failed transfer (e.g. the platform's available Stripe balance hasn't
// settled yet — captured charges take ~2 days before they're transferable,
// a normal Stripe operational reality) marks the payout 'failed' rather than
// 'paid'; failed payouts don't count against future balance, so the same
// money can be claimed again on retry.
//
// Deploy with:
//   supabase functions deploy create-payout
//
// Invoke from the client with supabase-js:
//   const { data, error } = await supabase.functions.invoke('create-payout');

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
  if (!driver || !driver.stripe_account_id) {
    return jsonResponse({ error: 'You need to set up payouts before cashing out.' }, 400);
  }

  let account;
  try {
    account = await stripe.accounts.retrieve(driver.stripe_account_id);
  } catch (stripeError: any) {
    console.error('Stripe account retrieve error:', stripeError);
    return jsonResponse({ error: 'Failed to look up payout account.' }, 500);
  }
  if (!account.payouts_enabled) {
    return jsonResponse({ error: 'Your payout account is not ready yet. Finish setting it up first.' }, 400);
  }

  const { data: payout, error: claimError } = await serviceClient.rpc('create_driver_payout', {
    p_driver_id: driver.id,
  });

  if (claimError) {
    if (claimError.message?.includes('no_balance_available')) {
      return jsonResponse({ error: 'No balance available to cash out.' }, 400);
    }
    console.error('Create driver payout error:', claimError);
    return jsonResponse({ error: 'Failed to process cashout.' }, 500);
  }

  try {
    const transfer = await stripe.transfers.create({
      amount: Math.round(payout.amount * 100),
      currency: 'usd',
      destination: driver.stripe_account_id,
    });

    await serviceClient
      .from('payouts')
      .update({ status: 'paid', stripe_transfer_id: transfer.id, updated_at: new Date().toISOString() })
      .eq('id', payout.id);

    return jsonResponse({ data: { status: 'paid', amount: payout.amount, stripeTransferId: transfer.id } }, 200);
  } catch (transferError: any) {
    await serviceClient
      .from('payouts')
      .update({ status: 'failed', updated_at: new Date().toISOString() })
      .eq('id', payout.id);

    console.error('Stripe transfer error:', transferError);
    return jsonResponse({ error: 'Cashout failed.' }, 500);
  }
});
