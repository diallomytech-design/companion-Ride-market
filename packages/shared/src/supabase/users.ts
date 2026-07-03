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

export const uploadProfilePicture = async (userId: string, fileUri: string) => {
  try {
    const fileName = `${userId}-${Date.now()}.jpg`;
    const fileData = await fetch(fileUri);
    const blob = await fileData.blob();

    const { error: uploadError } = await supabase.storage
      .from('profile-pictures')
      .upload(fileName, blob, { upsert: true });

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
