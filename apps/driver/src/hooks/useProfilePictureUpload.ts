import { useState } from 'react';
import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useSessionStore } from '../store/session.store';
import { uploadProfilePicture } from '@companion/shared';
import { imageToArrayBuffer } from '../utils/imageToArrayBuffer';

export function useProfilePictureUpload() {
  const userId = useSessionStore((s) => s.userId);
  const setSession = useSessionStore((s) => s.setSession);

  const [isUploading, setIsUploading] = useState(false);

  const pickAndUploadPhoto = async () => {
    if (!userId) {
      Alert.alert('Not signed in', 'Please sign in before updating your profile picture.');
      return;
    }

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Needed', 'We need access to your photos to update your profile picture.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets?.[0]) {
      setIsUploading(true);
      try {
        const arrayBuffer = await imageToArrayBuffer(result.assets[0].uri);
        const { error, avatarUrl } = await uploadProfilePicture(userId, arrayBuffer);
        if (error) {
          Alert.alert('Upload Failed', (error as any)?.message || 'Could not update profile picture. Please try again.');
        } else {
          setSession({ avatarUri: avatarUrl });
        }
      } catch (err: any) {
        Alert.alert('Upload Failed', err?.message || 'Could not update profile picture. Please try again.');
      } finally {
        setIsUploading(false);
      }
    }
  };

  return { isUploading, pickAndUploadPhoto };
}
