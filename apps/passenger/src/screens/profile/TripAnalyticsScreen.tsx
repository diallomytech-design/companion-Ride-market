import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, ActivityIndicator } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { useSessionStore } from '@/store/session.store';
import { ScreenContainer } from '@/components/ScreenContainer';
import { getUserTrips } from '@companion/shared';

const screenWidth = Dimensions.get('window').width;

interface RawTrip {
  from_location: string;
  to_location: string;
  final_price: number;
  status: string;
  rating: number | null;
  created_at: string;
}

interface RouteSummary {
  name: string;
  trips: number;
  avgCost: number;
}

interface MonthBucket {
  label: string;
  trips: number;
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function buildMonthlyBreakdown(trips: RawTrip[], monthCount = 6): MonthBucket[] {
  const now = new Date();
  const buckets: MonthBucket[] = [];

  for (let i = monthCount - 1; i >= 0; i--) {
    const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);

    const tripsInMonth = trips.filter((t) => {
      const d = new Date(t.created_at);
      return d >= monthStart && d < monthEnd;
    });

    buckets.push({
      label: monthStart.toLocaleDateString(undefined, { month: 'short' }),
      trips: tripsInMonth.length,
    });
  }

  return buckets;
}

export function TripAnalyticsScreen({ navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('tripAnalytics');
  const userId = useSessionStore((s) => s.userId);

  const [isLoading, setIsLoading] = useState(true);
  const [totalTrips, setTotalTrips] = useState(0);
  const [totalSpent, setTotalSpent] = useState(0);
  const [avgRating, setAvgRating] = useState<number | null>(null);
  const [monthlyData, setMonthlyData] = useState<MonthBucket[]>([]);
  const [favoriteRoutes, setFavoriteRoutes] = useState<RouteSummary[]>([]);

  useEffect(() => {
    const load = async () => {
      if (!userId) return;
      try {
        const response = await getUserTrips(userId);
        const allTrips = (response.data || []) as unknown as RawTrip[];
        const completed = allTrips.filter((t) => t.status === 'completed');

        setTotalTrips(completed.length);
        setTotalSpent(completed.reduce((sum, t) => sum + (t.final_price || 0), 0));

        const rated = completed.filter((t) => t.rating != null) as (RawTrip & { rating: number })[];
        setAvgRating(rated.length > 0 ? rated.reduce((sum, t) => sum + t.rating, 0) / rated.length : null);

        setMonthlyData(buildMonthlyBreakdown(completed));

        const routeMap = new Map<string, { trips: number; totalCost: number }>();
        completed.forEach((t) => {
          const key = `${t.from_location} → ${t.to_location}`;
          const entry = routeMap.get(key) || { trips: 0, totalCost: 0 };
          entry.trips += 1;
          entry.totalCost += t.final_price || 0;
          routeMap.set(key, entry);
        });
        const routes = Array.from(routeMap.entries())
          .map(([name, { trips, totalCost }]) => ({ name, trips, avgCost: totalCost / trips }))
          .sort((a, b) => b.trips - a.trips)
          .slice(0, 5);
        setFavoriteRoutes(routes);
      } catch (err) {
        console.error('Failed to load trip analytics:', err);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [userId]);

  const maxTrips = Math.max(...monthlyData.map((d) => d.trips), 1);

  if (isLoading) {
    return (
      <ScreenContainer edges={['top', 'bottom']}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.lime} />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={[styles.backButton, { color: theme.colors.textPrimary }]}>{t('back')}</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>{t('title')}</Text>
          <View style={{ width: 50 }} />
        </View>

        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Text style={styles.statIcon}>🚗</Text>
            <Text style={[styles.statValue, { color: theme.colors.textPrimary }]}>{totalTrips}</Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>{t('totalTrips')}</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Text style={styles.statIcon}>💰</Text>
            <Text style={[styles.statValue, { color: theme.colors.textPrimary }]}>${totalSpent.toFixed(2)}</Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>{t('totalSpent')}</Text>
          </View>
          {avgRating != null && (
            <View style={[styles.statCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
              <Text style={styles.statIcon}>⭐</Text>
              <Text style={[styles.statValue, { color: theme.colors.textPrimary }]}>{avgRating.toFixed(1)}</Text>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>{t('avgRatingGiven')}</Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: theme.colors.textSecondary }]}>{t('last6Months')}</Text>
          <View style={[styles.chartContainer, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <View style={styles.chart}>
              {monthlyData.map((data, idx) => {
                const height = (data.trips / maxTrips) * 150;
                return (
                  <View key={idx} style={styles.chartBar}>
                    <View style={styles.barWrapper}>
                      <View style={[styles.bar, { height: Math.max(height, 2), backgroundColor: theme.colors.lime }]} />
                    </View>
                    <Text style={[styles.barLabel, { color: theme.colors.textSecondary }]}>{data.label}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>

        {favoriteRoutes.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { color: theme.colors.textSecondary }]}>{t('topRoutes')}</Text>
            {favoriteRoutes.map((route, idx) => (
              <View
                key={idx}
                style={[styles.routeCard, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.routeName, { color: theme.colors.textPrimary }]} numberOfLines={1}>
                    {route.name}
                  </Text>
                  <Text style={[styles.routeInfo, { color: theme.colors.textSecondary }]}>
                    {t('tripCount', { count: route.trips })}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.routeCost, { color: theme.colors.lime }]}>${route.avgCost.toFixed(2)}</Text>
                  <Text style={[styles.routeAvg, { color: theme.colors.textHint }]}>{t('avg')}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {totalTrips === 0 && (
          <View style={styles.centerContainer}>
            <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
              {t('emptyText')}
            </Text>
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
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
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  statCard: {
    width: (screenWidth - 64) / 2,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
    gap: 4,
  },
  statIcon: {
    fontSize: 28,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  section: {
    marginVertical: 12,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  chartContainer: {
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  chart: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 180,
  },
  chartBar: {
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  barWrapper: {
    height: 150,
    justifyContent: 'flex-end',
    alignItems: 'center',
    flex: 1,
  },
  bar: {
    width: 20,
    borderRadius: 4,
  },
  barLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  routeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginVertical: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderBottomWidth: 1,
  },
  routeName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  routeInfo: {
    fontSize: 12,
  },
  routeCost: {
    fontSize: 14,
    fontWeight: '700',
  },
  routeAvg: {
    fontSize: 10,
  },
  bottomSpacer: {
    height: 20,
  },
});
