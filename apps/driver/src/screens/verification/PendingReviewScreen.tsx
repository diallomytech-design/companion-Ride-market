import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useTranslation } from 'react-i18next';
import { supabase, getDriverProfileWithDocuments } from '@companion/shared';
import { useTheme } from '../../theme/ThemeProvider';
import { useSessionStore } from '../../store/session.store';
import { computeVerificationStatus } from '../../utils/verificationStatus';

export function PendingReviewScreen({ navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('verification');
  const verificationStatus = useSessionStore((s) => s.verificationStatus);
  const userId = useSessionStore((s) => s.userId);
  const driverId = useSessionStore((s) => s.driverId);
  const setSession = useSessionStore((s) => s.setSession);

  useEffect(() => {
    if (!driverId || !userId) return;

    const refresh = async () => {
      const driverRes = await getDriverProfileWithDocuments(userId);
      if (!driverRes.data) return;
      const status = computeVerificationStatus(driverRes.data.verified, driverRes.documents);
      setSession({ verificationStatus: status });
    };

    const channel = supabase
      .channel(`pending-review-${driverId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'drivers', filter: `id=eq.${driverId}` },
        refresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'driver_documents', filter: `driver_id=eq.${driverId}` },
        refresh
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [driverId, userId, setSession]);

  // Auto-advance when verification status changes
  useEffect(() => {
    if (verificationStatus === 'verified') {
      navigation.getParent().navigate('Main');
    } else if (verificationStatus === 'rejected') {
      navigation.getParent().navigate('Rejected');
    }
  }, [verificationStatus, navigation]);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>📋</Text>
        </View>

        <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
          {t('pending.title')}
        </Text>

        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          {t('pending.subtitle')}
        </Text>

        <View style={styles.loaderContainer}>
          <ActivityIndicator
            size="large"
            color={theme.colors.lime}
            style={styles.loader}
          />
          <Text style={[styles.loaderText, { color: theme.colors.textSecondary }]}>
            {t('pending.waitingForReview')}
          </Text>
        </View>

        <View style={styles.infoBox}>
          <Text style={[styles.infoTitle, { color: theme.colors.textPrimary }]}>
            {t('pending.whatHappensNext')}
          </Text>
          <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
            {t('pending.steps')}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingVertical: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: 30,
  },
  icon: {
    fontSize: 80,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: 40,
  },
  loaderContainer: {
    alignItems: 'center',
    marginBottom: 50,
  },
  loader: {
    marginBottom: 16,
  },
  loaderText: {
    fontSize: 14,
  },
  infoBox: {
    width: '100%',
    paddingHorizontal: 16,
    paddingVertical: 20,
    borderRadius: 12,
    backgroundColor: 'rgba(204, 255, 0, 0.1)',
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 13,
    lineHeight: 20,
  },
});
