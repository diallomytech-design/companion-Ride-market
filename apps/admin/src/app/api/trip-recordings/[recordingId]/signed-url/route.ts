// Releases a signed URL for a single trip audio recording - the only way
// any human ever gets to listen to one (see 20240731000001_trip_recording_safety.sql:
// trip_recordings has zero SELECT/UPDATE/DELETE policies for `authenticated`,
// by design). superadmin-only, not just admin - listening to a recording of
// a private conversation is materially more sensitive than viewing a
// driver's license photo (which only needs requireAdmin() elsewhere in this
// app).
//
// A recording can only be released if it's actually tied to a filed safety
// report (released_report_id IS NOT NULL, set by the file-trip-safety-report
// Edge Function) - an admin cannot browse/listen to recordings nobody has
// reported.

import { requireSuperAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { logAdminAction } from '@/lib/adminAudit';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(
  _request: NextRequest,
  { params }: { params: { recordingId: string } }
) {
  try {
    const { serviceClient, user } = await requireSuperAdmin();
    const recordingId = params.recordingId;

    const { data: recording, error: recordingError } = await serviceClient
      .from('trip_recordings')
      .select('id, trip_id, storage_path, status, released_report_id')
      .eq('id', recordingId)
      .maybeSingle();

    if (recordingError) throw recordingError;
    if (!recording) {
      return NextResponse.json({ error: 'Recording not found.' }, { status: 404 });
    }
    if (!recording.released_report_id) {
      return NextResponse.json(
        { error: 'This recording is not tied to a filed safety report and cannot be released.' },
        { status: 403 }
      );
    }

    const { data: signed, error: signError } = await serviceClient.storage
      .from('trip-recordings')
      .createSignedUrl(recording.storage_path, 60 * 5);

    if (signError || !signed) {
      console.error('Error creating signed URL for trip recording:', signError);
      return NextResponse.json({ error: 'Failed to generate signed URL.' }, { status: 500 });
    }

    await serviceClient
      .from('trip_recordings')
      .update({ status: 'released_for_review', updated_at: new Date().toISOString() })
      .eq('id', recordingId);

    await logAdminAction(serviceClient, user.id, 'view_trip_recording', 'trip_recording', recordingId, {
      tripId: recording.trip_id,
      tripSafetyReportId: recording.released_report_id,
    });

    return NextResponse.json({ signedUrl: signed.signedUrl });
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Error releasing trip recording:', error);
    return NextResponse.json({ error: 'Failed to release recording.' }, { status: 500 });
  }
}
