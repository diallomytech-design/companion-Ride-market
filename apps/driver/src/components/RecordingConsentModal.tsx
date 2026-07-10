import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, ActivityIndicator } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeProvider';

interface RecordingConsentModalProps {
  visible: boolean;
  fromLocation: string;
  toLocation: string;
  isSubmitting: boolean;
  onAllow: () => void;
  onDecline: () => void;
}

// Blocking consent prompt shown before starting a trip that
// trip_requires_recording_consent() flagged as PA-involved (Pennsylvania is
// an all-party consent state for recording a conversation). Not shown at
// all for non-PA trips - those record automatically with just a passive
// notice, per the founder's chosen consent model. See
// 20240731000001_trip_recording_safety.sql's header comment and this
// session's plan for the legal caveat: this is a best-effort technical
// implementation of that model, not legal advice.
export function RecordingConsentModal({
  visible,
  fromLocation,
  toLocation,
  isSubmitting,
  onAllow,
  onDecline,
}: RecordingConsentModalProps) {
  const theme = useTheme();
  const { t } = useTranslation('recordingConsent');

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Text style={styles.icon}>🎙️</Text>
          <Text style={[styles.title, { color: theme.colors.textPrimary }]}>{t('title')}</Text>
          <Text style={[styles.route, { color: theme.colors.textSecondary }]}>
            {fromLocation} → {toLocation}
          </Text>
          <Text style={[styles.body, { color: theme.colors.textSecondary }]}>{t('body')}</Text>
          <Text style={[styles.legalNote, { color: theme.colors.textTertiary }]}>
            {t('legalNote')}
          </Text>

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.declineButton, { borderColor: theme.colors.border }]}
              onPress={onDecline}
              disabled={isSubmitting}
            >
              <Text style={[styles.declineButtonText, { color: theme.colors.textPrimary }]}>
                {t('decline')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.allowButton, { backgroundColor: theme.colors.lime, opacity: isSubmitting ? 0.6 : 1 }]}
              onPress={onAllow}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#1F1F1F" />
              ) : (
                <Text style={styles.allowButtonText}>{t('allow')}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  icon: {
    fontSize: 40,
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
  },
  route: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 12,
  },
  body: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 12,
  },
  legalNote: {
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'center',
    marginBottom: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  declineButton: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  declineButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  allowButton: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  allowButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F1F1F',
  },
});
