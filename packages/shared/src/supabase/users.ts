import { supabase } from './client';
import type { User } from './types';

export const getUserProfile = async (userId: string) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Get user profile error:', error);
    return { data: null, error };
  }
};

export const updateUserProfile = async (userId: string, updates: Partial<User>) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Update user profile error:', error);
    return { data: null, error };
  }
};

export const updatePushToken = async (userId: string, token: string) => {
  try {
    const { error } = await supabase
      .from('users')
      .update({ expo_push_token: token })
      .eq('id', userId);

    if (error) throw error;
    return { error: null };
  } catch (error) {
    console.error('Update push token error:', error);
    return { error };
  }
};

// Takes already-decoded file content (an ArrayBuffer), not a raw file:// URI.
// Reading the file itself requires a native module (expo-file-system), which
// belongs in each app rather than this shared, native-module-free package
// (see the per-app `imageToArrayBuffer` helpers) - and passing an ArrayBuffer
// directly, rather than a React Native Blob from `fetch(uri).blob()`, avoids
// a well-known RN/Supabase interop bug where the blob's content doesn't
// survive the hand-off to the storage upload's own fetch call and Supabase
// rejects it with "StorageApiError: No content provided" even though the
// blob looks non-empty locally.
export const uploadProfilePicture = async (userId: string, fileData: ArrayBuffer, contentType = 'image/jpeg') => {
  try {
    const fileName = `${userId}/avatar-${Date.now()}.jpg`;

    const { error: uploadError } = await supabase.storage
      .from('profile-pictures')
      .upload(fileName, fileData, { upsert: true, contentType });

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from('profile-pictures')
      .getPublicUrl(fileName);

    const { data, error } = await supabase
      .from('users')
      .update({ avatar_url: publicUrl })
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null, avatarUrl: publicUrl };
  } catch (error) {
    console.error('Upload profile picture error:', error);
    return { data: null, error, avatarUrl: null };
  }
};
