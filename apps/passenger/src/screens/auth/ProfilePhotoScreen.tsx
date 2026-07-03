import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';
import { useSessionStore } from '@/store/session.store';
import { uploadProfilePicture } from '@/lib/supabase';

export function ProfilePhotoScreen({ navigation }: any) {
  const theme = useTheme();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const userId = useSessionStore((s) => s.userId);
  const setAvatarUri = useSessionStore((s) => s.setSession);

  const pickImage = async (useCamera: boolean) => {
    try {
      setLoading(true);
      let result;

      if (useCamera) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert('Permission required', 'Camera access is needed to take a photo');
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
        });
      } else {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          Alert.alert('Permission required', 'Photo library access is needed');
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
        });
      }

      if (!result.canceled && result.assets[0]) {
        setSelectedImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = async () => {
    try {
      setLoading(true);
      if (selectedImage && userId) {
        const { avatarUrl, error } = await uploadProfilePicture(userId, selectedImage);
        if (error) {
          Alert.alert('Error', 'Failed to upload photo. Please try again.');
          return;
        }
        setAvatarUri({ avatarUri: avatarUrl });
      }
      navigation.replace('Main');
    } catch (error) {
      Alert.alert('Error', 'Failed to save photo');
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = async () => {
    try {
      setLoading(true);
      navigation.replace('Main');
    } catch (error) {
      Alert.alert('Error', 'Failed to skip photo setup');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer edges={['top']}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
      >
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
          Add Your Photo
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          Help passengers recognize you with a clear profile photo
        </Text>
      </View>

      <View style={styles.photoSection}>
        {selectedImage ? (
          <Image
            source={{ uri: selectedImage }}
            style={styles.selectedPhoto}
          />
        ) : (
          <View
            style={[
              styles.placeholderPhoto,
              { backgroundColor: theme.colors.border },
            ]}
          >
            <Text style={[styles.placeholderText, { color: theme.colors.textSecondary }]}>
              No photo selected
            </Text>
          </View>
        )}
      </View>

      <View style={styles.buttonGroup}>
        <TouchableOpacity
          style={[
            styles.photoButton,
            { backgroundColor: theme.colors.lime },
            loading && styles.disabled,
          ]}
          onPress={() => pickImage(true)}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#1F1F1F" />
          ) : (
            <Text style={[styles.photoButtonText, { color: '#1F1F1F' }]}>
              Take Photo
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.photoButton,
            { backgroundColor: theme.colors.surface },
            loading && styles.disabled,
          ]}
          onPress={() => pickImage(false)}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={theme.colors.textPrimary} />
          ) : (
            <Text style={[styles.photoButtonText, { color: theme.colors.textPrimary }]}>
              Choose from Library
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={[
          styles.continueBtn,
          { backgroundColor: theme.colors.lime },
          (!selectedImage || loading) && styles.disabled,
        ]}
        onPress={handleContinue}
        disabled={!selectedImage || loading}
      >
        {loading ? (
          <ActivityIndicator color="#1F1F1F" />
        ) : (
          <Text style={[styles.continueBtnText, { color: '#1F1F1F' }]}>
            Continue
          </Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={handleSkip} disabled={loading}>
        <Text
          style={[
            styles.skipText,
            { color: theme.colors.textTertiary },
          ]}
        >
          Skip for now
        </Text>
      </TouchableOpacity>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: 24,
    paddingTop: 48,
  },
  header: {
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  photoSection: {
    marginBottom: 40,
    alignItems: 'center',
  },
  selectedPhoto: {
    width: 200,
    height: 200,
    borderRadius: 100,
  },
  placeholderPhoto: {
    width: 200,
    height: 200,
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 14,
    fontWeight: '500',
  },
  buttonGroup: {
    gap: 12,
    marginBottom: 40,
  },
  photoButton: {
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  continueBtn: {
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  continueBtnText: {
    fontSize: 16,
    fontWeight: '600',
  },
  skipText: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.7,
  },
});
