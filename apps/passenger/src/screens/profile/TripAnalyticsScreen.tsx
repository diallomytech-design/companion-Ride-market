import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

const screenWidth = Dimensions.get('window').width;

interface TripStat {
  label: string;
  value: string;
  subtext: string;
  icon: string;
}

export function TripAnalyticsScreen({ navigation }: any) {
  const theme = useTheme();
  const [timeRange, setTimeRange] = useState('month');

  const stats: TripStat[] = [
    {
      label: 'Total Trips',
      value: '24',
      subtext: 'This month',
      icon: '🚗',
    },
    {
      label: 'Distance',
      value: '342 mi',
      subtext: 'Total traveled',
      icon: '📍',
    },
    {
      label: 'Spent',
      value: '$654.32',
      subtext: 'Total cost',
      icon: '💰',
    },
    {
      label: 'Avg. Rating',
      value: '4.9',
      subtext: 'Driver ratings',
      icon: '⭐',
    },
  ];

  const monthlyData = [
    { month: 'Jan', trips: 12, spent: 245 },
    { month: 'Feb', trips: 15, spent: 320 },
    { month: 'Mar', trips: 18, spent: 380 },
    { month: 'Apr', trips: 22, spent: 450 },
    { month: 'May', trips: 20, spent: 410 },
    { month: 'Jun', trips: 24, spent: 540 },
  ];

  const favoriteRoutes = [
    { name: 'Home → Work', trips: 12, distance: '24 mi', avgCost: '$18.50' },
    { name: 'Work → Home', trips: 11, distance: '24 mi', avgCost: '$18.50' },
    { name: 'Home → Downtown', trips: 8, distance: '14 mi', avgCost: '$12.30' },
  ];

  const carbonSaved = Math.floor(342 * 0.21); // Approximate CO2 saved vs car

  const maxTrips = Math.max(...monthlyData.map((d) => d.trips));

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
      >
        {/* Header */}
        <View
          style={[
            styles.header,
            { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border },
          ]}
        >
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={[styles.backButton, { color: theme.colors.textPrimary }]}>
              ← Back
            </Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
            Trip Analytics
          </Text>
          <View style={{ width: 50 }} />
        </View>

        {/* Time Range Filter */}
        <View
          style={[
            styles.filterContainer,
            { backgroundColor: theme.colors.background },
          ]}
        >
          {['week', 'month', 'year'].map((range) => (
            <TouchableOpacity
              key={range}
              style={[
                styles.filterButton,
                {
                  backgroundColor: timeRange === range ? theme.colors.lime : 'transparent',
                  borderColor: theme.colors.border,
                },
              ]}
              onPress={() => setTimeRange(range)}
            >
              <Text
                style={[
                  styles.filterText,
                  {
                    color: timeRange === range ? '#1F1F1F' : theme.colors.textSecondary,
                    fontWeight: timeRange === range ? '700' : '500',
                  },
                ]}
              >
                {range.charAt(0).toUpperCase() + range.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          {stats.map((stat, idx) => (
            <View
              key={idx}
              style={[
                styles.statCard,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
              ]}
            >
              <Text style={styles.statIcon}>{stat.icon}</Text>
              <Text style={[styles.statValue, { color: theme.colors.textPrimary }]}>
                {stat.value}
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                {stat.label}
              </Text>
              <Text style={[styles.statSubtext, { color: theme.colors.textHint }]}>
                {stat.subtext}
              </Text>
            </View>
          ))}
        </View>

        {/* Environmental Impact */}
        <View
          style={[
            styles.impactCard,
            {
              backgroundColor: theme.colors.success + '15',
              borderColor: theme.colors.success + '40',
            },
          ]}
        >
          <Text style={styles.impactIcon}>🌱</Text>
          <View>
            <Text style={[styles.impactTitle, { color: theme.colors.success }]}>
              Environmental Impact
            </Text>
            <Text style={[styles.impactText, { color: theme.colors.textPrimary }]}>
              You've saved ~{carbonSaved}kg of CO₂ by choosing shared rides!
            </Text>
          </View>
        </View>

        {/* Monthly Trend */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: theme.colors.textSecondary }]}>
            MONTHLY TREND
          </Text>

          <View
            style={[
              styles.chartContainer,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
          >
            <View style={styles.chart}>
              {monthlyData.map((data, idx) => {
                const height = (data.trips / maxTrips) * 150;
                return (
                  <View key={idx} style={styles.chartBar}>
                    <View style={styles.barWrapper}>
                      <View
                        style={[
                          styles.bar,
                          {
                            height,
                            backgroundColor: theme.colors.lime,
                          },
                        ]}
                      />
                    </View>
                    <Text style={[styles.barLabel, { color: theme.colors.textSecondary }]}>
                      {data.month}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View
            style={[
              styles.chartLegend,
              { backgroundColor: theme.colors.surface },
            ]}
          >
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: theme.colors.lime }]} />
              <Text style={[styles.legendText, { color: theme.colors.textSecondary }]}>
                Trips per month
              </Text>
            </View>
          </View>
        </View>

        {/* Favorite Routes */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: theme.colors.textSecondary }]}>
            TOP ROUTES
          </Text>

          {favoriteRoutes.map((route, idx) => (
            <View
              key={idx}
              style={[
                styles.routeCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderBottomColor: theme.colors.border,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.routeName, { color: theme.colors.textPrimary }]}>
                  {route.name}
                </Text>
                <Text style={[styles.routeInfo, { color: theme.colors.textSecondary }]}>
                  {route.trips} trips • {route.distance}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.routeCost, { color: theme.colors.lime }]}>
                  {route.avgCost}
                </Text>
                <Text style={[styles.routeAvg, { color: theme.colors.textHint }]}>
                  avg
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Achievements */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: theme.colors.textSecondary }]}>
            ACHIEVEMENTS
          </Text>

          <View style={styles.achievementGrid}>
            <View
              style={[
                styles.achievementBadge,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
              ]}
            >
              <Text style={styles.badgeIcon}>🎯</Text>
              <Text style={[styles.badgeTitle, { color: theme.colors.textPrimary }]}>
                500 Mi
              </Text>
              <Text style={[styles.badgeDesc, { color: theme.colors.textSecondary }]}>
                Travel 500 miles
              </Text>
            </View>

            <View
              style={[
                styles.achievementBadge,
                { backgroundColor: theme.colors.lime },
              ]}
            >
              <Text style={styles.badgeIcon}>⭐</Text>
              <Text style={[styles.badgeTitle, { color: '#1F1F1F' }]}>
                5 Star
              </Text>
              <Text style={[styles.badgeDesc, { color: '#1F1F1F' }]}>
                Maintain 4.8+ rating
              </Text>
            </View>

            <View
              style={[
                styles.achievementBadge,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
              ]}
            >
              <Text style={styles.badgeIcon}>🎁</Text>
              <Text style={[styles.badgeTitle, { color: theme.colors.textPrimary }]}>
                Referrer
              </Text>
              <Text style={[styles.badgeDesc, { color: theme.colors.textSecondary }]}>
                Refer 5 friends
              </Text>
            </View>
          </View>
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
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  filterText: {
    fontSize: 12,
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
  statSubtext: {
    fontSize: 11,
  },
  impactCard: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  impactIcon: {
    fontSize: 28,
  },
  impactTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  impactText: {
    fontSize: 12,
    lineHeight: 16,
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
  chartLegend: {
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 12,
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
  achievementGrid: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 12,
  },
  achievementBadge: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
    gap: 4,
  },
  badgeIcon: {
    fontSize: 32,
    marginBottom: 4,
  },
  badgeTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  badgeDesc: {
    fontSize: 10,
    textAlign: 'center',
  },
  bottomSpacer: {
    height: 20,
  },
});
