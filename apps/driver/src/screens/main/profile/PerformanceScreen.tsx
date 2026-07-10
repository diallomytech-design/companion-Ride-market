import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../theme/ThemeProvider';
import { useSessionStore } from '../../../store/session.store';
import { getDriverProfile, getDriverTrips, type Driver, type Trip } from '@companion/shared';
import { Avatar } from '../../../components/home/Avatar';

function formatCurrency(value: number, locale: string) {
  return `$${value.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function PerformanceScreen() {
  const theme = useTheme();
  const { t, i18n } = useTranslation('performance');
  const driverId = useSessionStore((s) => s.driverId);
  const avatarUri = useSessionStore((s) => s.avatarUri);
  const firstName = useSessionStore((s) => s.firstName);
  const queryClient = useQueryClient();

  const [isLoading, setIsLoading] = useState(true);
  const [profile, setProfile] = useState<Driver | null>(null);
  const [totalEarnings, setTotalEarnings] = useState(0);

  useEffect(() => {
    const load = async () => {
      if (!driverId) return;
      try {
        const [profileRes, tripsRes] = await Promise.all([
          getDriverProfile(driverId),
          // Shared cache entry (queryKey ['driverTrips', driverId]) with
          // HomeScreen/TripsScreen/EarningsScreen instead of independently
          // re-querying the same trip history.
          queryClient.fetchQuery({
            queryKey: ['driverTrips', driverId],
            queryFn: () => getDriverTrips(driverId),
            staleTime: 10_000,
          }),
        ]);

        if (profileRes.data) {
          setProfile(profileRes.data as Driver);
        }

        const trips = ((tripsRes.data || []) as unknown as Trip[]).filter(
          (trip) => trip.status === 'completed'
        );
        setTotalEarnings(trips.reduce((sum, trip) => sum + (trip.final_price || 0), 0));
      } catch (err) {
        console.error('Failed to load performance:', err);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [driverId, queryClient]);

  if (isLoading || !profile) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.lime} />
      </View>
    );
  }

  const stats = [
    { label: t('stats.trips'), value: `${profile.total_trips}` },
    { label: t('stats.rating'), value: `${profile.rating.toFixed(1)} ★` },
    { label: t('stats.acceptanceRate'), value: `${profile.acceptance_rate}%` },
    { label: t('stats.completionRate'), value: `${profile.completion_rate}%` },
    { label: t('stats.cancellationRate'), value: `${profile.cancellation_rate}%` },
    { label: t('stats.yearsActive'), value: `${profile.years_active}` },
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={[styles.heroCard, { backgroundColor: theme.colors.lime + '15' }]}>
          <Avatar imageUri={avatarUri} name={firstName} size={56} showBorder />
          {firstName ? (
            <Text style={[styles.heroName, { color: theme.colors.textPrimary }]}>
              {firstName}
            </Text>
          ) : null}
          <Text style={[styles.heroLabel, { color: theme.colors.textSecondary }]}>
            {t('totalEarnings')}
          </Text>
          <Text style={[styles.heroValue, { color: theme.colors.lime }]}>
            {formatCurrency(totalEarnings, i18n.language)}
          </Text>
        </View>

        <View style={styles.statsGrid}>
          {stats.map((stat) => (
            <View
              key={stat.label}
              style={[styles.statCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
            >
              <Text style={[styles.statValue, { color: theme.colors.textPrimary }]}>{stat.value}</Text>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>{stat.label}</Text>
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
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  heroCard: {
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  heroName: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 10,
    marginBottom: 4,
  },
  heroLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  heroValue: {
    fontSize: 32,
    fontWeight: '700',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    width: '47%',
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 16,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
});
