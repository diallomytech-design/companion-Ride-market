import { requireAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { logAdminAction } from '@/lib/adminAudit';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export async function GET(
  _request: NextRequest,
  { params }: { params: { driverId: string } }
) {
  try {
    const { serviceClient, user } = await requireAdmin();
    const driverId = params.driverId;

    // Get the document records to find storage paths
    const { data: documents, error: docsError } = await serviceClient
      .from('driver_documents')
      .select('*')
      .eq('driver_id', driverId);

    if (docsError) throw docsError;

    // Return empty array if no documents found
    if (!documents || documents.length === 0) {
      return NextResponse.json([]);
    }

    // Generate fresh signed URLs for all documents in one round-trip (5-minute
    // expiry) instead of one Storage API call per document.
    const { data: signedUrls, error: signError } = await serviceClient.storage
      .from('driver-documents')
      .createSignedUrls(
        documents.map((doc) => doc.storage_path),
        60 * 5
      );

    if (signError) {
      console.error('Error creating signed URLs:', signError);
    }

    const documentsWithUrls = documents.map((doc, index) => {
      const signed = signedUrls?.[index];
      if (!signed || signed.error) {
        if (signed?.error) {
          console.error(`Error creating signed URL for ${doc.doc_type}:`, signed.error);
        }
        return {
          id: doc.id,
          doc_type: doc.doc_type,
          status: doc.status,
          rejection_reason: doc.rejection_reason,
          storage_path: doc.storage_path,
        };
      }

      return {
        id: doc.id,
        doc_type: doc.doc_type,
        status: doc.status,
        rejection_reason: doc.rejection_reason,
        storage_path: doc.storage_path,
        signedUrl: signed.signedUrl,
      };
    });

    await logAdminAction(serviceClient, user.id, 'view_driver_documents', 'driver', params.driverId);

    return NextResponse.json(documentsWithUrls);
  } catch (error) {
    if (error instanceof UnauthorizedError) return NextResponse.json({ error: error.message }, { status: 401 });
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('Error generating signed URLs:', error);
    return NextResponse.json({ error: 'Failed to generate URLs' }, { status: 500 });
  }
}
