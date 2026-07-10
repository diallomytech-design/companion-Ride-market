import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { TRIP_STATUS_I18N_KEYS, type Trip } from '@companion/shared';
import { useTheme } from '../../theme/ThemeProvider';

export interface UpcomingTripsSectionProps {
  trips: Trip[];
  onTripPress: (tripId: string) => void;
  onViewAllPress?: () => void;
  isLoading?: boolean;
}

function formatDepartureTime(value: string | null, locale: string): string | null {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  const datePart = date.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
  const timePart = date.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
  return `${datePart}, ${timePart}`;
}

function formatPrice(value: number, locale: string): string {
  return `$${value.toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function UpcomingTripsSection({
  trips,
  onTripPress,
  onViewAllPress,
  isLoading,
}: UpcomingTripsSectionProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation('home');

  const showViewAll = trips.length > 3 && !!onViewAllPress;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.textPrimary }]}>{t('upcomingTrips.title')}</Text>
        {showViewAll ? (
          <TouchableOpacity onPress={onViewAllPress}>
            <Text style={[styles.viewAll, { color: theme.colors.lime }]}>{t('upcomingTrips.viewAll')}</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={theme.colors.lime} />
        </View>
      ) : trips.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: theme.colors.textTertiary }]}>
            {t('upcomingTrips.empty')}
          </Text>
        </View>
      ) : (
        trips.slice(0, 3).map((trip) => {
          const departureLabel = formatDepartureTime(trip.departure_time, i18n.language);
          const isLimeStatus = trip.status === 'confirmed' || trip.status === 'ongoing';
          const pillBackgroundColor = isLimeStatus
            ? `${theme.colors.lime}20`
            : `${theme.colors.warning}20`;
          const pillTextColor = isLimeStatus ? theme.colors.lime : theme.colors.warning;

          return (
            <TouchableOpacity
              key={trip.id}
              activeOpacity={0.85}
              onPress={() => onTripPress(trip.id)}
              style={[
                styles.card,
                {
                  backgroundColor: theme.colors.surface,
                  borderRadius: theme.radius.medium,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <View style={styles.routeRow}>
                <Text
                  style={[styles.routeText, { color: theme.colors.textPrimary }]}
                  numberOfLines={1}
                >
                  {trip.from_location} → {trip.to_location}
                </Text>
                <View style={[styles.statusPill, { backgroundColor: pillBackgroundColor }]}>
                  <Text style={[styles.statusPillText, { color: pillTextColor }]}>
                    {t(TRIP_STATUS_I18N_KEYS[trip.status], { ns: 'shared' })}
                  </Text>
                </View>
              </View>

              <View style={styles.detailsRow}>
                <Text style={[styles.departureText, { color: theme.colors.textSecondary }]}>
                  {departureLabel ?? ''}
                </Text>
                <Text style={[styles.priceText, { color: theme.colors.lime }]}>
                  {formatPrice(trip.final_price, i18n.language)}
                </Text>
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
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  viewAll: {
    fontSize: 13,
    fontWeight: '600',
  },
  loadingContainer: {
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 13,
  },
  card: {
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  routeText: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  departureText: {
    fontSize: 12,
  },
  priceText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
