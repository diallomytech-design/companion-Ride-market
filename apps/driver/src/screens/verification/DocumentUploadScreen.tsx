import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../../theme/ThemeProvider';
import { useSessionStore } from '../../store/session.store';
import { uploadDriverDocument } from '@companion/shared';

type DocumentType = 'license' | 'insurance' | 'vehicle_registration' | 'selfie';

interface DocumentItem {
  type: DocumentType;
  label: string;
  description: string;
  icon: string;
  uri: string | null;
}

const DOCUMENTS: DocumentItem[] = [
  {
    type: 'license',
    label: 'Driver License',
    description: 'Clear photo of your driver\'s license front',
    icon: '🪪',
    uri: null,
  },
  {
    type: 'insurance',
    label: 'Insurance Document',
    description: 'Valid insurance certificate or policy',
    icon: '📋',
    uri: null,
  },
  {
    type: 'vehicle_registration',
    label: 'Vehicle Registration',
    description: 'Registration document for your vehicle',
    icon: '📄',
    uri: null,
  },
  {
    type: 'selfie',
    label: 'Selfie with License',
    description: 'Photo of you holding your license',
    icon: '🤳',
    uri: null,
  },
];

export function DocumentUploadScreen({ navigation }: any) {
  const theme = useTheme();
  const driverId = useSessionStore((s) => s.driverId);
  const [documents, setDocuments] = useState<DocumentItem[]>(DOCUMENTS);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const pickImage = async (index: number) => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Needed', 'We need access to your photos to upload documents.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.cancelled && result.assets?.[0]) {
        const newDocuments = [...documents];
        newDocuments[index].uri = result.assets[0].uri;
        setDocuments(newDocuments);
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const handleUploadAll = async () => {
    // Check all documents are selected
    const emptyDoc = documents.find((doc) => !doc.uri);
    if (emptyDoc) {
      setError(`Please upload ${emptyDoc.label}`);
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      if (!driverId) throw new Error('Driver ID not found');

      // Upload all documents
      const uploadPromises = documents.map((doc) => {
        if (!doc.uri) throw new Error(`Missing ${doc.label}`);
        return uploadDriverDocument(driverId, doc.type, doc.uri);
      });

      const results = await Promise.all(uploadPromises);

      // Check for errors
      const failedUpload = results.find((r) => r.error);
      if (failedUpload) throw failedUpload.error;

      // Navigate to pending review
      navigation.getParent().navigate('VerificationGate', {
        screen: 'PendingReview',
      });
    } catch (err: any) {
      setError(err?.message || 'Failed to upload documents. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Upload Documents</Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            We need to verify your identity and vehicle before you can start driving
          </Text>
        </View>

        {error ? (
          <View style={[styles.errorBox, { backgroundColor: theme.colors.error + '20' }]}>
            <Text style={[styles.errorText, { color: theme.colors.error }]}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.documentsContainer}>
          {documents.map((doc, index) => (
            <View
              key={doc.type}
              style={[
                styles.documentCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: doc.uri ? theme.colors.lime : theme.colors.border,
                  borderWidth: 2,
                },
              ]}
            >
              <View style={styles.documentHeader}>
                <View style={styles.documentInfo}>
                  <Text style={styles.documentIcon}>{doc.icon}</Text>
                  <View style={styles.documentTextContainer}>
                    <Text style={[styles.documentLabel, { color: theme.colors.textPrimary }]}>
                      {doc.label}
                    </Text>
                    <Text style={[styles.documentDescription, { color: theme.colors.textSecondary }]}>
                      {doc.description}
                    </Text>
                  </View>
                </View>
                {doc.uri ? (
                  <View style={styles.statusBadge}>
                    <Text style={styles.statusText}>✓</Text>
                  </View>
                ) : null}
              </View>

              {doc.uri && (
                <View style={styles.previewContainer}>
                  <Image source={{ uri: doc.uri }} style={styles.previewImage} />
                </View>
              )}

              <TouchableOpacity
                onPress={() => pickImage(index)}
                disabled={isLoading}
                style={[
                  styles.uploadButton,
                  {
                    backgroundColor: theme.colors.lime,
                  },
                ]}
              >
                <Text style={[styles.uploadButtonText, { color: '#1F1F1F' }]}>
                  {doc.uri ? 'Change Photo' : 'Upload Photo'}
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>

        <TouchableOpacity
          onPress={handleUploadAll}
          disabled={isLoading || documents.some((doc) => !doc.uri)}
          style={[
            styles.submitButton,
            {
              backgroundColor:
                isLoading || documents.some((doc) => !doc.uri)
                  ? theme.colors.lime + '40'
                  : theme.colors.lime,
            },
          ]}
        >
          {isLoading ? (
            <ActivityIndicator color="#1F1F1F" />
          ) : (
            <Text style={[styles.submitButtonText, { color: '#1F1F1F' }]}>
              Submit for Review
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  header: {
    marginBottom: 30,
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
  errorBox: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 24,
  },
  errorText: {
    fontSize: 14,
    fontWeight: '500',
  },
  documentsContainer: {
    gap: 16,
    marginBottom: 30,
  },
  documentCard: {
    borderRadius: 12,
    padding: 16,
  },
  documentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  documentInfo: {
    flexDirection: 'row',
    gap: 12,
    flex: 1,
  },
  documentIcon: {
    fontSize: 32,
  },
  documentTextContainer: {
    flex: 1,
  },
  documentLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  documentDescription: {
    fontSize: 12,
    lineHeight: 16,
  },
  statusBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#CCFF00',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  previewContainer: {
    height: 120,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 12,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  uploadButton: {
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  submitButton: {
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
