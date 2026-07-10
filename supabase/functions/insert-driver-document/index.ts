// Supabase Edge Function: insert-driver-document
//
// Why this exists:
// The `authenticated` Postgres role currently lacks the column grants needed
// for the driver app to INSERT/UPSERT into `driver_documents` directly (see
// supabase/migrations/20240704000001_driver_admin_foundation.sql line ~71-73,
// which SHOULD grant INSERT (driver_id, doc_type, storage_path) but is not
// taking effect in the live project — separate investigation in progress).
//
// This function lets the driver app upload the file to Storage client-side
// (that path already works, storage RLS is fine) and then call this function
// over HTTPS to write the row using the service_role key, which bypasses
// RLS and column grants entirely. The service_role key never leaves this
// server-side function.
//
// Deploy with:
//   supabase functions deploy insert-driver-document
//
// Invoke from the client with supabase-js:
//   const { data, error } = await supabase.functions.invoke('insert-driver-document', {
//     body: { driverId, docType },
//   });
//
// supabase-js automatically attaches the caller's current session JWT as the
// `Authorization: Bearer <token>` header, which we validate below.
//
// Security audit finding EDGE-01: this function used to accept a
// client-supplied `storagePath` and only checked that `driverId` belonged to
// the caller — it never verified the storage path itself was the caller's
// own. Since `drivers` is world-readable and every document lives at the
// predictable path `${user.id}/${docType}.jpg`, an attacker could look up a
// real verified driver's user id and submit that driver's real document path
// as their own, passing review with someone else's identity documents. Fixed
// by deriving the path server-side from the verified `user.id` instead of
// ever trusting a client-supplied path.

import { createClient } from 'jsr:@supabase/supabase-js@2';

const ALLOWED_DOC_TYPES = ['license', 'insurance', 'vehicle_registration', 'selfie'] as const;
type DocType = (typeof ALLOWED_DOC_TYPES)[number];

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
  // CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed. Use POST.' }, 405);
  }

  // --- 1. Parse & validate request body -------------------------------------------------
  let body: { driverId?: string; docType?: string };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const { driverId, docType } = body;

  if (!driverId || typeof driverId !== 'string') {
    return jsonResponse({ error: 'driverId is required and must be a string.' }, 400);
  }
  if (!docType || typeof docType !== 'string' || !ALLOWED_DOC_TYPES.includes(docType as DocType)) {
    return jsonResponse(
      { error: `docType must be one of: ${ALLOWED_DOC_TYPES.join(', ')}` },
      400
    );
  }

  // --- 2. Validate the caller's JWT to get the authenticated user -----------------------
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return jsonResponse({ error: 'Missing Authorization header.' }, 401);
  }
  const jwt = authHeader.replace(/^Bearer\s+/i, '');

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  // Client used only to validate the caller's JWT (anon-key semantics via getUser).
  const authClient = createClient(supabaseUrl, serviceRoleKey);
  const {
    data: { user },
    error: userError,
  } = await authClient.auth.getUser(jwt);

  if (userError || !user) {
    return jsonResponse({ error: 'Invalid or expired session. Please sign in again.' }, 401);
  }

  // --- 3. Service-role client for the privileged work ------------------------------------
  const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Defense in depth: verify driverId actually belongs to the authenticated user.
  // Don't trust the client-supplied driverId blindly, even though we're
  // already bypassing RLS with the service_role key.
  const { data: driver, error: driverError } = await serviceClient
    .from('drivers')
    .select('id, user_id')
    .eq('id', driverId)
    .maybeSingle();

  if (driverError) {
    console.error('Failed to verify driver:', driverError);
    return jsonResponse({ error: 'Failed to verify driver.' }, 500);
  }
  if (!driver || driver.user_id !== user.id) {
    return jsonResponse({ error: 'driverId does not belong to the authenticated user.' }, 403);
  }

  // Derive the storage path from the verified caller's own id — never trust
  // a client-supplied path (see the EDGE-01 comment at the top of this file).
  const storagePath = `${user.id}/${docType}.jpg`;

  // --- 4. Upsert the driver_documents row -------------------------------------------------
  const { data, error } = await serviceClient
    .from('driver_documents')
    .upsert(
      {
        driver_id: driverId,
        doc_type: docType,
        storage_path: storagePath,
        status: 'pending', // any re-upload resets review status
        rejection_reason: null,
        reviewed_by: null,
        reviewed_at: null,
      },
      { onConflict: 'driver_id,doc_type' }
    )
    .select()
    .single();

  if (error) {
    console.error('Database error inserting driver document:', error);
    return jsonResponse({ error: 'Failed to save document.' }, 500);
  }

  return jsonResponse({ data }, 200);
});
