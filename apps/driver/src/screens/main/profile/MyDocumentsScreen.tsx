import React, { useState, useCallback } from 'react';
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
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useTheme } from '../../../theme/ThemeProvider';
import { useSessionStore } from '../../../store/session.store';
import {
  getDriverDocuments,
  uploadDriverDocument,
  type DocumentType,
  type DriverDocument,
} from '@companion/shared';

interface DocDefinition {
  type: DocumentType;
  icon: string;
}

const DOC_DEFINITIONS: DocDefinition[] = [
  { type: 'license', icon: '🪪' },
  { type: 'insurance', icon: '📋' },
  { type: 'vehicle_registration', icon: '📄' },
  { type: 'selfie', icon: '🤳' },
];

function statusLabel(status: string | undefined, t: TFunction) {
  if (status === 'approved') return t('status.approved');
  if (status === 'rejected') return t('status.rejected');
  if (status === 'pending') return t('status.pending');
  return t('status.notUploaded');
}

function statusColor(theme: ReturnType<typeof useTheme>, status?: string) {
  if (status === 'approved') return theme.colors.success;
  if (status === 'rejected') return theme.colors.error;
  if (status === 'pending') return theme.colors.warning;
  return theme.colors.textTertiary;
}

export function MyDocumentsScreen() {
  const theme = useTheme();
  const { t } = useTranslation('myDocuments');
  const driverId = useSessionStore((s) => s.driverId);

  const [documents, setDocuments] = useState<DriverDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [uploadingType, setUploadingType] = useState<DocumentType | null>(null);

  const loadDocuments = useCallback(async () => {
    if (!driverId) return;
    try {
      const response = await getDriverDocuments(driverId);
      if (response.data) setDocuments(response.data as unknown as DriverDocument[]);
    } catch (err) {
      console.error('Failed to load documents:', err);
    } finally {
      setIsLoading(false);
    }
  }, [driverId]);

  useFocusEffect(
    useCallback(() => {
      loadDocuments();
    }, [loadDocuments])
  );

  const handleReupload = async (docType: DocumentType) => {
    if (!driverId) return;

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(t('alerts.permissionTitle'), t('alerts.permissionMessage'));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.[0]) return;

    setUploadingType(docType);
    try {
      const response = await uploadDriverDocument(driverId, docType, result.assets[0].uri);
      if (response.error) throw response.error;
      Alert.alert(t('alerts.successTitle'), t('alerts.successMessage'));
      await loadDocuments();
    } catch (err: any) {
      Alert.alert(t('alerts.uploadFailedTitle'), err?.message || t('alerts.uploadErrorFallback'));
    } finally {
      setUploadingType(null);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.lime} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            {t('subtitle')}
          </Text>
        </View>

        {DOC_DEFINITIONS.map((def) => {
          const doc = documents.find((d) => d.doc_type === def.type);
          const canReupload = !doc || doc.status === 'pending' || doc.status === 'rejected';
          const isUploading = uploadingType === def.type;

          return (
            <View
              key={def.type}
              style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
            >
              <View style={styles.cardHeader}>
                <Text style={styles.docIcon}>{def.icon}</Text>
                <View style={styles.cardHeaderText}>
                  <Text style={[styles.docLabel, { color: theme.colors.textPrimary }]}>{t(`docTypes.${def.type}`)}</Text>
                  <Text style={[styles.docStatus, { color: statusColor(theme, doc?.status) }]}>
                    {statusLabel(doc?.status, t)}
                  </Text>
                </View>
              </View>

              {doc?.status === 'rejected' && doc.rejection_reason ? (
                <View style={[styles.reasonBox, { backgroundColor: theme.colors.error + '15' }]}>
                  <Text style={[styles.reasonText, { color: theme.colors.error }]}>
                    {doc.rejection_reason}
                  </Text>
                </View>
              ) : null}

              {canReupload && (
                <TouchableOpacity
                  onPress={() => handleReupload(def.type)}
                  disabled={isUploading}
                  style={[
                    styles.uploadButton,
                    { backgroundColor: isUploading ? theme.colors.lime + '80' : theme.colors.lime },
                  ]}
                >
                  {isUploading ? (
                    <ActivityIndicator size="small" color="#1F1F1F" />
                  ) : (
                    <Text style={styles.uploadButtonText}>
                      {doc ? t('reupload') : t('upload')}
                    </Text>
                  )}
                </TouchableOpacity>
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  docIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  cardHeaderText: {
    flex: 1,
  },
  docLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  docStatus: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  reasonBox: {
    borderRadius: 8,
    padding: 10,
    marginTop: 12,
  },
  reasonText: {
    fontSize: 12,
  },
  uploadButton: {
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
  },
  uploadButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F1F1F',
  },
});
