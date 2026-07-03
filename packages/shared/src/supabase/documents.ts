import { supabase } from './client';
import type { DocumentType } from './types';

export const uploadDriverDocument = async (driverId: string, docType: DocumentType, fileUri: string) => {
  try {
    const fileName = `${docType}.jpg`;
    const fileData = await fetch(fileUri);
    const blob = await fileData.blob();

    // Path format: <userId>/<docType>.jpg
    const userId = (await supabase.auth.getUser()).data?.user?.id;
    if (!userId) throw new Error('Not authenticated');

    const filePath = `${userId}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('driver-documents')
      .upload(filePath, blob, { upsert: true });

    if (uploadError) throw uploadError;

    // Upsert the document row
    const { data, error } = await supabase
      .from('driver_documents')
      .upsert({
        driver_id: driverId,
        doc_type: docType,
        storage_path: filePath,
      }, { onConflict: 'driver_id,doc_type' })
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Upload driver document error:', error);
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
