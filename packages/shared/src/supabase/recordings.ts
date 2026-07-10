import { supabase } from './client';
import { extractFunctionErrorMessage } from './functionError';

export interface TripRecordingConsentStatus {
  consent_required: boolean;
  my_status: 'pending' | 'granted' | 'declined';
  other_party_status: 'pending' | 'granted' | 'declined' | null;
}

// RLS on trip_recording_consents only ever returns the caller's own row, so
// "did the other party respond" is only knowable through this SECURITY
// DEFINER RPC - see get_trip_recording_consent_status() in
// 20240731000001_trip_recording_safety.sql.
export const getTripRecordingConsentStatus = async (tripId: string) => {
  try {
    const { data, error } = await supabase.rpc('get_trip_recording_consent_status', {
      p_trip_id: tripId,
    });
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    return { data: (row as TripRecordingConsentStatus) ?? null, error: null };
  } catch (error) {
    console.error('Get trip recording consent status error:', error);
    return { data: null, error };
  }
};

export const respondToRecordingConsent = async (tripId: string, granted: boolean) => {
  try {
    const { data, error } = await supabase.rpc('respond_to_recording_consent', {
      p_trip_id: tripId,
      p_granted: granted,
    });
    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Respond to recording consent error:', error);
    return { data: null, error };
  }
};

// Uploads a completed audio segment to the private trip-recordings bucket,
// then finalizes its metadata row via the finalize-trip-recording Edge
// Function (service_role) - which re-derives the storage path itself from
// the caller's own JWT rather than trusting this client-supplied one, same
// defensive pattern as insert-driver-document.
export const uploadTripRecordingSegment = async (
  tripId: string,
  role: 'passenger' | 'driver',
  fileUri: string,
  durationSeconds: number
) => {
  try {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    const userId = authData?.user?.id;
    if (!userId) throw new Error('Not authenticated');

    const fileData = await fetch(fileUri);
    if (!fileData.ok) throw new Error(`Failed to read recording file: ${fileData.statusText}`);
    const arrayBuffer = await fileData.arrayBuffer();
    if (!arrayBuffer || arrayBuffer.byteLength === 0) throw new Error('Recording file is empty');

    const segmentId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const storagePath = `${tripId}/${userId}/${segmentId}.m4a`;

    const { error: uploadError } = await supabase.storage
      .from('trip-recordings')
      .upload(storagePath, arrayBuffer, { upsert: false, contentType: 'audio/m4a' });
    if (uploadError) throw uploadError;

    const { data: fnData, error: fnError } = await supabase.functions.invoke('finalize-trip-recording', {
      body: { tripId, segmentId, role, durationSeconds, fileSizeBytes: arrayBuffer.byteLength },
    });
    if (fnError) {
      const message = await extractFunctionErrorMessage(fnError, 'errors.finalizeTripRecording');
      throw new Error(message);
    }

    return { data: (fnData as { data?: unknown } | null)?.data ?? null, error: null };
  } catch (error) {
    console.error('Upload trip recording segment error:', error);
    return { data: null, error };
  }
};

export const fileTripSafetyReport = async (
  tripId: string,
  category: 'safety_incident' | 'harassment' | 'accident' | 'other',
  description: string
) => {
  try {
    const { data: fnData, error: fnError } = await supabase.functions.invoke('file-trip-safety-report', {
      body: { tripId, category, description },
    });
    if (fnError) {
      const message = await extractFunctionErrorMessage(fnError, 'errors.fileTripSafetyReport');
      throw new Error(message);
    }
    return { data: (fnData as { data?: unknown } | null)?.data ?? null, error: null };
  } catch (error) {
    console.error('File trip safety report error:', error);
    return { data: null, error };
  }
};
