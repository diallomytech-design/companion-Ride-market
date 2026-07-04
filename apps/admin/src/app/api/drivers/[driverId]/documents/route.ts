import { requireAdmin, UnauthorizedError, ForbiddenError } from '@/lib/supabase/admin-guard';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  _request: NextRequest,
  { params }: { params: { driverId: string } }
) {
  try {
    const { serviceClient } = await requireAdmin();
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

    // Generate fresh signed URLs for each document (5-minute expiry)
    const documentsWithUrls = await Promise.all(
      documents.map(async (doc) => {
        try {
          const { data, error } = await serviceClient.storage
            .from('driver-documents')
            .createSignedUrl(doc.storage_path, 60 * 5); // 5 minutes

          if (error) {
            console.error(`Error creating signed URL for ${doc.doc_type}:`, error);
            // Return document without signed URL if storage fails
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
            signedUrl: data.signedUrl,
          };
        } catch (err) {
          console.error(`Error processing document ${doc.doc_type}:`, err);
          return {
            id: doc.id,
            doc_type: doc.doc_type,
            status: doc.status,
            rejection_reason: doc.rejection_reason,
            storage_path: doc.storage_path,
          };
        }
      })
    );

    return NextResponse.json(documentsWithUrls);
  } catch (error) {
    console.error('Error generating signed URLs:', error);

    // Return proper HTTP status codes for auth errors
    if (error instanceof UnauthorizedError) {
      return NextResponse.json(
        { error: error.message },
        { status: 401 }
      );
    }

    if (error instanceof ForbiddenError) {
      return NextResponse.json(
        { error: error.message },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate URLs' },
      { status: 500 }
    );
  }
}
