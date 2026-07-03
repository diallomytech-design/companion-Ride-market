import { requireAdmin } from '@/lib/supabase/admin-guard';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  request: NextRequest,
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
    if (!documents || documents.length === 0) {
      return NextResponse.json(
        { error: 'No documents found' },
        { status: 404 }
      );
    }

    // Generate fresh signed URLs for each document (5-minute expiry)
    const signedUrls = await Promise.all(
      documents.map(async (doc) => {
        const { data, error } = await serviceClient.storage
          .from('driver-documents')
          .createSignedUrl(doc.storage_path, 60 * 5); // 5 minutes

        if (error) throw error;

        return {
          docType: doc.doc_type,
          status: doc.status,
          signedUrl: data.signedUrl,
        };
      })
    );

    return NextResponse.json({ documents: signedUrls });
  } catch (error) {
    console.error('Error generating signed URLs:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate URLs' },
      { status: 401 }
    );
  }
}
