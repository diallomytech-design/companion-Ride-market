import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { Trip } from '@companion/shared';
import { useTheme } from '../../theme/ThemeProvider';

export interface RecentActivitySectionProps {
  trips: Trip[]; // caller passes already-filtered recent trips (status completed/cancelled), most-recent-first; render up to the first 5
  onTripPress: (tripId: string) => void;
  isLoading?: boolean;
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function formatCurrency(value: number): string {
  return `$${value.toFixed(2)}`;
}

export function RecentActivitySection({
  trips,
  onTripPress,
  isLoading = false,
}: RecentActivitySectionProps) {
  const theme = useTheme();
  const { t } = useTranslation('home');

  const visibleTrips = trips.slice(0, 5);

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: theme.colors.textPrimary }]}>{t('recentActivity.title')}</Text>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={theme.colors.lime} />
        </View>
      ) : visibleTrips.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: theme.colors.textTertiary }]}>
            {t('recentActivity.empty')}
          </Text>
        </View>
      ) : (
        visibleTrips.map((trip, index) => {
          const isLast = index === visibleTrips.length - 1;
          const isCompleted = trip.status === 'completed';
          const iconBackgroundColor = isCompleted
            ? `${theme.colors.success}20`
            : `${theme.colors.error}20`;
          const iconColor = isCompleted ? theme.colors.success : theme.colors.error;
          const iconGlyph = isCompleted ? '✓' : '✕';
          const dateValue = trip.arrival_time ?? trip.created_at;

          return (
            <TouchableOpacity
              key={trip.id}
              activeOpacity={0.7}
              onPress={() => onTripPress(trip.id)}
              style={[
                styles.row,
                !isLast && { borderBottomWidth: 1, borderBottomColor: theme.colors.border },
              ]}
            >
              <View style={[styles.icon, { backgroundColor: iconBackgroundColor }]}>
                <Text style={[styles.iconGlyph, { color: iconColor }]}>{iconGlyph}</Text>
              </View>

              <View style={styles.middle}>
                <Text
                  style={[styles.route, { color: theme.colors.textPrimary }]}
                  numberOfLines={1}
                >
                  {trip.from_location} → {trip.to_location}
                </Text>
                <Text style={[styles.date, { color: theme.colors.textSecondary }]}>
                  {formatDate(dateValue)}
                </Text>
              </View>

              <View style={styles.right}>
                <Text style={[styles.price, { color: theme.colors.textPrimary }]}>
                  {formatCurrency(trip.final_price)}
                </Text>
                {trip.rating != null ? (
                  <Text style={[styles.rating, { color: theme.colors.textTertiary }]}>
                    ★ {trip.rating.toFixed(1)}
                  </Text>
                ) : null}
              </View>
            </TouchableOpacity>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 20,
    marginTop: 24,
    marginBottom: 24,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  loadingContainer: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  emptyContainer: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGlyph: {
    fontSize: 16,
    fontWeight: '700',
  },
  middle: {
    flex: 1,
    marginLeft: 12,
  },
  route: {
    fontSize: 14,
    fontWeight: '600',
  },
  date: {
    fontSize: 12,
    marginTop: 2,
  },
  right: {
    alignItems: 'flex-end',
  },
  price: {
    fontSize: 14,
    fontWeight: '700',
  },
  rating: {
    fontSize: 11,
    marginTop: 2,
  },
});
