import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  ScrollView,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

export function DocumentUploadScreen({ navigation, route }: any) {
  const theme = useTheme();
  const { rideId, driverName, from, to } = route?.params || {};
  const [frontImage, setFrontImage] = useState<string | null>(null);
  const [backImage, setBackImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const pickImage = async (type: 'front' | 'back') => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission required', 'Photo library access is needed');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 10],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        if (type === 'front') {
          setFrontImage(result.assets[0].uri);
        } else {
          setBackImage(result.assets[0].uri);
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const handleSubmit = async () => {
    if (!frontImage || !backImage) {
      Alert.alert('Missing Documents', 'Please upload both front and back of your ID');
      return;
    }

    setLoading(true);

    // Simulate upload delay
    setTimeout(() => {
      setLoading(false);
      navigation.navigate('DocumentVerification', {
        rideId,
        driverName,
        from,
        to,
      });
    }, 2000);
  };

  return (
    <ScreenContainer edges={['top']}>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
      >
        {/* Header */}
        <View style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={[styles.backButton, { color: theme.colors.textPrimary }]}>← Back</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>Verify Your Identity</Text>
        </View>

        {/* Content */}
        <View style={styles.content}>
          {/* Title & Description */}
          <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
            Upload Government ID
          </Text>
          <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
            We need to verify your identity before booking. This is required for your first trip. Your documents are secure and encrypted.
          </Text>

          {/* Security Badge */}
          <View style={[styles.securityBadge, { backgroundColor: theme.colors.lime }]}>
            <Text style={styles.securityIcon}>🔒</Text>
            <View>
              <Text style={[styles.securityTitle, { color: '#1F1F1F' }]}>
                Secure & Encrypted
              </Text>
              <Text style={[styles.securityText, { color: '#1F1F1F' }]}>
                Your data is protected
              </Text>
            </View>
          </View>

          {/* Front ID Card */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
              Front of ID
            </Text>
            <TouchableOpacity
              style={[
                styles.uploadBox,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: frontImage ? theme.colors.lime : theme.colors.border,
                },
              ]}
              onPress={() => pickImage('front')}
            >
              {frontImage ? (
                <>
                  <Image source={{ uri: frontImage }} style={styles.previewImage} />
                  <View
                    style={[styles.checkmark, { backgroundColor: theme.colors.lime }]}
                  >
                    <Text style={styles.checkmarkText}>✓</Text>
                  </View>
                </>
              ) : (
                <>
                  <Text style={[styles.uploadIcon, { color: theme.colors.lime }]}>
                    📷
                  </Text>
                  <Text style={[styles.uploadText, { color: theme.colors.textPrimary }]}>
                    Tap to upload front
                  </Text>
                  <Text style={[styles.uploadSubtext, { color: theme.colors.textSecondary }]}>
                    Driver's License, Passport, etc.
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Back ID Card */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
              Back of ID
            </Text>
            <TouchableOpacity
              style={[
                styles.uploadBox,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: backImage ? theme.colors.lime : theme.colors.border,
                },
              ]}
              onPress={() => pickImage('back')}
            >
              {backImage ? (
                <>
                  <Image source={{ uri: backImage }} style={styles.previewImage} />
                  <View
                    style={[styles.checkmark, { backgroundColor: theme.colors.lime }]}
                  >
                    <Text style={styles.checkmarkText}>✓</Text>
                  </View>
                </>
              ) : (
                <>
                  <Text style={[styles.uploadIcon, { color: theme.colors.lime }]}>
                    📷
                  </Text>
                  <Text style={[styles.uploadText, { color: theme.colors.textPrimary }]}>
                    Tap to upload back
                  </Text>
                  <Text style={[styles.uploadSubtext, { color: theme.colors.textSecondary }]}>
                    Other side of ID
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Requirements */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
              Document Requirements
            </Text>
            <View style={styles.requirementsList}>
              <View style={styles.requirementItem}>
                <Text style={[styles.requirementCheck, { color: theme.colors.lime }]}>
                  ✓
                </Text>
                <Text style={[styles.requirementText, { color: theme.colors.textSecondary }]}>
                  Clear photos of entire ID
                </Text>
              </View>
              <View style={styles.requirementItem}>
                <Text style={[styles.requirementCheck, { color: theme.colors.lime }]}>
                  ✓
                </Text>
                <Text style={[styles.requirementText, { color: theme.colors.textSecondary }]}>
                  Current government-issued ID
                </Text>
              </View>
              <View style={styles.requirementItem}>
                <Text style={[styles.requirementCheck, { color: theme.colors.lime }]}>
                  ✓
                </Text>
                <Text style={[styles.requirementText, { color: theme.colors.textSecondary }]}>
                  No filters or editing
                </Text>
              </View>
              <View style={styles.requirementItem}>
                <Text style={[styles.requirementCheck, { color: theme.colors.lime }]}>
                  ✓
                </Text>
                <Text style={[styles.requirementText, { color: theme.colors.textSecondary }]}>
                  All information must be readable
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Submit Button */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.submitButton, { backgroundColor: theme.colors.lime }]}
            onPress={handleSubmit}
            disabled={loading || !frontImage || !backImage}
          >
            <Text style={[styles.submitButtonText, { color: '#1F1F1F' }]}>
              {loading ? '⏳ Uploading...' : '✓ Continue'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  backButton: {
    fontSize: 14,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
  },
  securityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 24,
    gap: 12,
  },
  securityIcon: {
    fontSize: 24,
  },
  securityTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  securityText: {
    fontSize: 12,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  uploadBox: {
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 200,
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
  },
  checkmark: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmarkText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  uploadIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  uploadText: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  uploadSubtext: {
    fontSize: 12,
  },
  requirementsList: {
    gap: 12,
  },
  requirementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  requirementCheck: {
    fontSize: 18,
    fontWeight: '700',
  },
  requirementText: {
    fontSize: 13,
    flex: 1,
  },
  buttonContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  submitButton: {
    paddingVertical: 16,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  bottomSpacer: {
    height: 20,
  },
});
