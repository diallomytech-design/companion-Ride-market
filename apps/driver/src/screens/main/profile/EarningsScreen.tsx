import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../theme/ThemeProvider';
import { useSessionStore } from '../../../store/session.store';
import { getDriverTrips, type Trip } from '@companion/shared';

interface WeekBucket {
  label: string;
  total: number;
  tripCount: number;
}

function startOfWeek(date: Date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day;
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function buildWeeklyBreakdown(trips: Trip[], weekCount = 6): WeekBucket[] {
  const now = new Date();
  const currentWeekStart = startOfWeek(now);

  const buckets: WeekBucket[] = [];
  for (let i = weekCount - 1; i >= 0; i--) {
    const weekStart = new Date(currentWeekStart);
    weekStart.setDate(weekStart.getDate() - i * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const tripsInWeek = trips.filter((t) => {
      const tripDate = new Date(t.arrival_time || t.created_at);
      return tripDate >= weekStart && tripDate < weekEnd;
    });

    buckets.push({
      label: weekStart.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      total: tripsInWeek.reduce((sum, t) => sum + (t.final_price || 0), 0),
      tripCount: tripsInWeek.length,
    });
  }

  return buckets;
}

function formatCurrency(value: number, locale: string) {
  return `$${value.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function EarningsScreen({ navigation }: any) {
  const theme = useTheme();
  const { t, i18n } = useTranslation('earnings');
  const driverId = useSessionStore((s) => s.driverId);
  const queryClient = useQueryClient();

  const [isLoading, setIsLoading] = useState(true);
  const [totalEarnings, setTotalEarnings] = useState(0);
  const [totalTrips, setTotalTrips] = useState(0);
  const [thisWeekEarnings, setThisWeekEarnings] = useState(0);
  const [thisMonthEarnings, setThisMonthEarnings] = useState(0);
  const [weeklyBreakdown, setWeeklyBreakdown] = useState<WeekBucket[]>([]);

  useEffect(() => {
    const load = async () => {
      if (!driverId) return;
      try {
        // Shared cache entry (queryKey ['driverTrips', driverId]) with
        // HomeScreen/TripsScreen instead of independently re-querying the
        // same trip history.
        const response = await queryClient.fetchQuery({
          queryKey: ['driverTrips', driverId],
          queryFn: () => getDriverTrips(driverId),
          staleTime: 10_000,
        });
        const trips = ((response.data || []) as unknown as Trip[]).filter(
          (t) => t.status === 'completed'
        );

        const now = new Date();
        const weekStart = startOfWeek(now);
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

        setTotalEarnings(trips.reduce((sum, t) => sum + (t.final_price || 0), 0));
        setTotalTrips(trips.length);

        setThisWeekEarnings(
          trips
            .filter((t) => new Date(t.arrival_time || t.created_at) >= weekStart)
            .reduce((sum, t) => sum + (t.final_price || 0), 0)
        );
        setThisMonthEarnings(
          trips
            .filter((t) => new Date(t.arrival_time || t.created_at) >= monthStart)
            .reduce((sum, t) => sum + (t.final_price || 0), 0)
        );

        setWeeklyBreakdown(buildWeeklyBreakdown(trips));
      } catch (err) {
        console.error('Failed to load earnings:', err);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [driverId, queryClient]);

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.lime} />
      </View>
    );
  }

  const maxWeekTotal = Math.max(...weeklyBreakdown.map((w) => w.total), 1);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={[styles.heroCard, { backgroundColor: theme.colors.lime + '15' }]}>
          <Text style={[styles.heroLabel, { color: theme.colors.textSecondary }]}>{t('earnings.totalEarnings')}</Text>
          <Text style={[styles.heroValue, { color: theme.colors.lime }]}>
            {formatCurrency(totalEarnings, i18n.language)}
          </Text>
          <Text style={[styles.heroSubtitle, { color: theme.colors.textSecondary }]}>
            {t('earnings.completedTrips', { count: totalTrips })}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.cashOutButton, { backgroundColor: theme.colors.lime }]}
          onPress={() => navigation.navigate('Cashout')}
        >
          <Text style={[styles.cashOutButtonText, { color: '#1F1F1F' }]}>{t('earnings.cashOut')}</Text>
        </TouchableOpacity>

        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Text style={[styles.summaryLabel, { color: theme.colors.textSecondary }]}>{t('earnings.thisWeek')}</Text>
            <Text style={[styles.summaryValue, { color: theme.colors.textPrimary }]}>
              {formatCurrency(thisWeekEarnings, i18n.language)}
            </Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Text style={[styles.summaryLabel, { color: theme.colors.textSecondary }]}>{t('earnings.thisMonth')}</Text>
            <Text style={[styles.summaryValue, { color: theme.colors.textPrimary }]}>
              {formatCurrency(thisMonthEarnings, i18n.language)}
            </Text>
          </View>
        </View>

        <Text style={[styles.sectionLabel, { color: theme.colors.textPrimary }]}>{t('earnings.last6Weeks')}</Text>
        <View
          style={[styles.chartCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
        >
          {weeklyBreakdown.map((week) => (
            <View key={week.label} style={styles.weekRow}>
              <Text style={[styles.weekLabel, { color: theme.colors.textSecondary }]}>{week.label}</Text>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${Math.max(4, (week.total / maxWeekTotal) * 100)}%`,
                      backgroundColor: theme.colors.lime,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.weekValue, { color: theme.colors.textPrimary }]}>
                {formatCurrency(week.total, i18n.language)}
              </Text>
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
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  heroCard: {
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  heroLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  heroValue: {
    fontSize: 36,
    fontWeight: '700',
    marginTop: 8,
  },
  heroSubtitle: {
    fontSize: 13,
    marginTop: 6,
  },
  cashOutButton: {
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  cashOutButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  summaryCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 12,
  },
  chartCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  weekLabel: {
    fontSize: 12,
    fontWeight: '600',
    width: 56,
  },
  barTrack: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginHorizontal: 10,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  weekValue: {
    fontSize: 12,
    fontWeight: '700',
    width: 68,
    textAlign: 'right',
  },
});
