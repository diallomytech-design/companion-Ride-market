import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

// Static explainer, not a toggle - trip audio recording (when it applies)
// is automatic for active trips, not a passenger-configurable setting. This
// replaces the dead "Audio Recording" card that used to sit on
// EmergencySosScreen with no real feature behind it.
export function AudioRecordingInfoScreen({ navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('audioRecordingInfo');

  const points = [
    { icon: '🎙️', title: t('points.automatic.title'), body: t('points.automatic.body') },
    { icon: '🔒', title: t('points.encrypted.title'), body: t('points.encrypted.body') },
    { icon: '📋', title: t('points.reviewOnly.title'), body: t('points.reviewOnly.body') },
    { icon: '🗑️', title: t('points.autoDelete.title'), body: t('points.autoDelete.body') },
    { icon: '✅', title: t('points.consent.title'), body: t('points.consent.body') },
  ];

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={[styles.backButton, { color: theme.colors.textPrimary }]}>{t('back')}</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>{t('title')}</Text>
          <View style={{ width: 50 }} />
        </View>

        <Text style={[styles.intro, { color: theme.colors.textSecondary }]}>{t('intro')}</Text>

        {points.map((point) => (
          <View
            key={point.title}
            style={[styles.pointCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
          >
            <Text style={styles.pointIcon}>{point.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.pointTitle, { color: theme.colors.textPrimary }]}>{point.title}</Text>
              <Text style={[styles.pointBody, { color: theme.colors.textSecondary }]}>{point.body}</Text>
            </View>
          </View>
        ))}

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
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    fontSize: 14,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  intro: {
    fontSize: 13,
    lineHeight: 19,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  pointCard: {
    flexDirection: 'row',
    gap: 12,
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
  pointIcon: {
    fontSize: 24,
  },
  pointTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  pointBody: {
    fontSize: 12,
    lineHeight: 17,
  },
  bottomSpacer: {
    height: 24,
  },
});
