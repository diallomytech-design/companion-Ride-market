// Supabase Edge Function: validate-promo-code
//
// Thin client-facing wrapper around the validate_promo_code(...) RPC, used by
// the checkout screen to preview a discount before paying. Verifies the
// caller's JWT and passes the real (verified) user id to the RPC — never
// trusts a client-supplied user id. The actual authorization/discount that
// gets charged is decided again, independently, inside create-payment-intent
// (this function's result is a preview only).
//
// Deploy with:
//   supabase functions deploy validate-promo-code
//
// Invoke from the client with supabase-js:
//   const { data, error } = await supabase.functions.invoke('validate-promo-code', {
//     body: { code, ridePrice },
//   });

import { createClient } from 'jsr:@supabase/supabase-js@2';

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

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed. Use POST.' }, 405);
  }

  let body: { code?: string; ridePrice?: number };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const { code } = body;
  const ridePrice = body.ridePrice;
  if (!code || typeof code !== 'string') {
    return jsonResponse({ error: 'code is required and must be a string.' }, 400);
  }
  if (typeof ridePrice !== 'number' || ridePrice <= 0) {
    return jsonResponse({ error: 'ridePrice is required and must be a positive number.' }, 400);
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

  const { data, error } = await serviceClient.rpc('validate_promo_code', {
    p_code: code,
    p_user_id: user.id,
    p_ride_price: ridePrice,
  });

  if (error) {
    console.error('Failed to validate promo code:', error);
    return jsonResponse({ error: 'Failed to validate promo code.' }, 500);
  }

  const result = Array.isArray(data) ? data[0] : data;
  return jsonResponse({ data: result }, 200);
});
