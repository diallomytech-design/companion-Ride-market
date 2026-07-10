import { supabase } from './client';
import type { DocumentType } from './types';

export const uploadDriverDocument = async (driverId: string, docType: DocumentType, fileUri: string) => {
  try {
    // Validate inputs
    if (!driverId) throw new Error('Driver ID is required');
    if (!docType) throw new Error('Document type is required');
    if (!fileUri) throw new Error('File URI is required');

    console.log(`[Upload] Starting document upload: driverId=${driverId}, docType=${docType}`);

    // Get authenticated user
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError) {
      throw new Error(`Auth error: ${authError.message}`);
    }

    const userId = authData?.user?.id;
    if (!userId) {
      throw new Error('Not authenticated - no user ID found. Please sign in again.');
    }

    console.log(`[Upload] User authenticated: ${userId}`);

    // Fetch file from URI
    console.log(`[Upload] Fetching file from URI: ${fileUri}`);
    const fileData = await fetch(fileUri);
    if (!fileData.ok) {
      throw new Error(`Failed to fetch file: ${fileData.statusText}`);
    }

    // Use arrayBuffer instead of blob for better React Native compatibility
    const arrayBuffer = await fileData.arrayBuffer();
    if (!arrayBuffer || arrayBuffer.byteLength === 0) {
      throw new Error('File is empty or invalid');
    }
    console.log(`[Upload] File loaded: ${arrayBuffer.byteLength} bytes`);

    // Upload to storage
    const fileName = `${docType}.jpg`;
    const filePath = `${userId}/${fileName}`;
    console.log(`[Upload] Uploading to storage: bucket=driver-documents, path=${filePath}`);

    const { error: uploadError, data: uploadData } = await supabase.storage
      .from('driver-documents')
      .upload(filePath, arrayBuffer, { upsert: true });

    if (uploadError) {
      throw new Error(`Storage upload failed: ${uploadError.message}`);
    }

    console.log(`[Upload] Storage upload successful`);

    // Insert/update document record in database via Edge Function
    // (direct table upsert is blocked by a Postgres GRANT issue on driver_documents;
    // the Edge Function performs the write with service_role privileges instead)
    console.log(`[Upload] Creating database record: driver_id=${driverId}, doc_type=${docType}, path=${filePath}`);

    const { data: fnData, error: fnError } = await supabase.functions.invoke('insert-driver-document', {
      body: { driverId, docType },
    });

    if (fnError) {
      // On a non-2xx response, supabase-js sets `data` to null and returns the raw
      // Response on `error.context` (FunctionsHttpError) - parse it to surface the
      // function's JSON `{ error: string }` body instead of a generic HTTP message.
      let details: string | undefined;
      const context = (fnError as { context?: Response }).context;
      if (context && typeof context.json === 'function') {
        try {
          const body = await context.json();
          details = body?.error;
        } catch {
          // response body wasn't JSON - fall back to fnError.message below
        }
      }
      throw new Error(`Database error: ${details ?? fnError.message}`);
    }

    const data = (fnData as { data?: { id: string } } | null)?.data;

    if (!data) {
      throw new Error('Database record created but no data returned');
    }

    console.log(`[Upload] Document upload complete: id=${data.id}`);
    return { data, error: null };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`[Upload] FAILED - ${errorMessage}`, error);
    return { data: null, error };
  }
};

export const getDriverDocuments = async (driverId: string) => {
  try {
    const { data, error } = await supabase
      .from('driver_documents')
      .select('*')
      .eq('driver_id', driverId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Get driver documents error:', error);
    return { data: null, error };
  }
};
