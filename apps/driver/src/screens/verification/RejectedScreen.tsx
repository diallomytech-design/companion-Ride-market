import React, { useState, useEffect } from 'react';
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
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme/ThemeProvider';
import { useSessionStore } from '../../store/session.store';
import { getDriverDocuments, uploadDriverDocument } from '@companion/shared';

type DocumentType = 'license' | 'insurance' | 'vehicle_registration' | 'selfie';

interface RejectedDocument {
  type: DocumentType;
  icon: string;
  rejectionReason: string;
}

const documentIcons: Record<DocumentType, string> = {
  license: '🪪',
  insurance: '📋',
  vehicle_registration: '📄',
  selfie: '🤳',
};

export function RejectedScreen({ navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('verification');
  const driverId = useSessionStore((s) => s.driverId);
  const [rejectedDocuments, setRejectedDocuments] = useState<RejectedDocument[]>([]);
  const [selectedDocumentType, setSelectedDocumentType] = useState<DocumentType | null>(null);
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadRejectedDocuments();
  }, []);

  const loadRejectedDocuments = async () => {
    try {
      if (!driverId) throw new Error(t('rejected.errors.missingDriverId'));

      const response = await getDriverDocuments(driverId);
      if (response.error) throw response.error;
      if (!response.data) return;

      const rejected = response.data
        .filter((doc) => doc.status === 'rejected')
        .map((doc) => ({
          type: doc.doc_type as DocumentType,
          icon: documentIcons[doc.doc_type as DocumentType] || '📄',
          rejectionReason: doc.rejection_reason || t('rejected.defaultRejectionReason'),
        }));

      setRejectedDocuments(rejected);
    } catch (err: any) {
      setError(err?.message || t('rejected.errors.loadFallback'));
    } finally {
      setIsLoading(false);
    }
  };

  const pickImage = async (docType: DocumentType) => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('rejected.alerts.permissionTitle'), t('rejected.alerts.permissionMessage'));
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]) {
        setSelectedDocumentType(docType);
        setSelectedImageUri(result.assets[0].uri);
      }
    } catch (err) {
      Alert.alert(t('rejected.alerts.errorTitle'), t('rejected.errors.pickImageFallback'));
    }
  };

  const handleReupload = async () => {
    if (!selectedDocumentType || !selectedImageUri) return;

    setIsUploading(true);
    setError('');

    try {
      if (!driverId) throw new Error(t('rejected.errors.missingDriverId'));

      const response = await uploadDriverDocument(
        driverId,
        selectedDocumentType,
        selectedImageUri
      );

      if (response.error) throw response.error;

      // Show success and reload
      Alert.alert(t('rejected.alerts.successTitle'), t('rejected.alerts.successMessage'));
      setSelectedDocumentType(null);
      setSelectedImageUri(null);
      await loadRejectedDocuments();
    } catch (err: any) {
      setError(err?.message || t('rejected.errors.uploadFallback'));
    } finally {
      setIsUploading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.lime} />
        </View>
      </View>
    );
  }

  if (rejectedDocuments.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>✓</Text>
          <Text style={[styles.emptyTitle, { color: theme.colors.textPrimary }]}>
            {t('rejected.allApprovedTitle')}
          </Text>
          <Text style={[styles.emptySubtitle, { color: theme.colors.textSecondary }]}>
            {t('rejected.allApprovedSubtitle')}
          </Text>
          <TouchableOpacity
            onPress={() => navigation.getParent().navigate('Main')}
            style={[styles.button, { backgroundColor: theme.colors.lime }]}
          >
            <Text style={[styles.buttonText, { color: '#1F1F1F' }]}>{t('rejected.startDriving')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
            {t('rejected.title')}
          </Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            {t('rejected.subtitle', { count: rejectedDocuments.length })}
          </Text>
        </View>

        {error ? (
          <View style={[styles.errorBox, { backgroundColor: theme.colors.error + '20' }]}>
            <Text style={[styles.errorText, { color: theme.colors.error }]}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.documentsContainer}>
          {rejectedDocuments.map((doc) => (
            <View
              key={doc.type}
              style={[
                styles.documentCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.error + '50',
                  borderWidth: 2,
                },
              ]}
            >
              <View style={styles.documentHeader}>
                <Text style={styles.documentIcon}>{doc.icon}</Text>
                <View style={styles.documentInfo}>
                  <Text style={[styles.documentLabel, { color: theme.colors.textPrimary }]}>
                    {t(`docTypes.${doc.type}`, { ns: 'myDocuments' })}
                  </Text>
                  <Text style={[styles.rejectionReason, { color: theme.colors.error }]}>
                    {doc.rejectionReason}
                  </Text>
                </View>
              </View>

              {selectedDocumentType === doc.type && selectedImageUri ? (
                <View style={styles.previewContainer}>
                  <Image source={{ uri: selectedImageUri }} style={styles.previewImage} />
                </View>
              ) : null}

              <View style={styles.buttonGroup}>
                <TouchableOpacity
                  onPress={() => pickImage(doc.type)}
                  disabled={isUploading}
                  style={[
                    styles.pickButton,
                    {
                      backgroundColor: theme.colors.lime,
                    },
                  ]}
                >
                  <Text style={[styles.pickButtonText, { color: '#1F1F1F' }]}>
                    {selectedDocumentType === doc.type && selectedImageUri
                      ? t('rejected.changePhoto')
                      : t('rejected.selectPhoto')}
                  </Text>
                </TouchableOpacity>

                {selectedDocumentType === doc.type && selectedImageUri && (
                  <TouchableOpacity
                    onPress={handleReupload}
                    disabled={isUploading}
                    style={[
                      styles.uploadButton,
                      {
                        backgroundColor: theme.colors.lime,
                        opacity: isUploading ? 0.6 : 1,
                      },
                    ]}
                  >
                    {isUploading ? (
                      <ActivityIndicator color="#1F1F1F" size="small" />
                    ) : (
                      <Text style={[styles.uploadButtonText, { color: '#1F1F1F' }]}>
                        {t('rejected.upload')}
                      </Text>
                    )}
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
    gap: 12,
    marginBottom: 12,
  },
  documentIcon: {
    fontSize: 32,
  },
  documentInfo: {
    flex: 1,
  },
  documentLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  rejectionReason: {
    fontSize: 13,
    lineHeight: 18,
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
  buttonGroup: {
    flexDirection: 'row',
    gap: 12,
  },
  pickButton: {
    flex: 1,
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  uploadButton: {
    paddingHorizontal: 20,
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 80,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 30,
  },
  button: {
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
