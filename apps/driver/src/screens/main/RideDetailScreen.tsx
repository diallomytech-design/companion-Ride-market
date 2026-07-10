import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useTheme } from '../../theme/ThemeProvider';
import { getTripsForRide, getRideById, type TripStatus } from '@companion/shared';
import { Avatar } from '../../components/home/Avatar';
import { translateErrorMessage } from '../../i18n';

// Raw shape returned by getTripsForRide: a `trips` row joined with its
// `passenger` (users row). Field names match the real Postgres schema.
interface RawTrip {
  id: string;
  final_price: number;
  status: TripStatus;
  rating: number | null;
  passenger: {
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
  } | null;
}

interface RideParam {
  id: string;
  from_location: string;
  to_location: string;
  departure_time: string;
  seats_available: number;
  price_per_seat: number;
  status: string;
}

function statusColor(theme: ReturnType<typeof useTheme>, status: TripStatus) {
  if (status === 'completed') return theme.colors.lime;
  if (status === 'ongoing') return theme.colors.warning;
  if (status === 'cancelled') return theme.colors.error;
  return theme.colors.textSecondary;
}

function statusLabel(status: TripStatus, t: TFunction) {
  if (status === 'ongoing') return t('status.ongoing', { ns: 'rideDetail' });
  if (status === 'confirmed') return t('status.confirmed', { ns: 'rideDetail' });
  if (status === 'completed') return t('status.completed', { ns: 'rideDetail' });
  if (status === 'cancelled') return t('status.cancelled', { ns: 'rideDetail' });
  return t('status.pending', { ns: 'rideDetail' });
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function RideDetailScreen({ route, navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('rideDetail');
  const initialRide: RideParam = route.params.ride;

  // Render the nav param immediately, then replace it with a fresh fetch by
  // id on focus — seats_available/status can change (an offer gets
  // accepted, the ride gets cancelled) while this screen is open.
  const [ride, setRide] = useState<RideParam>(initialRide);
  const [passengers, setPassengers] = useState<RawTrip[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRide = useCallback(async () => {
    if (!initialRide?.id) return;
    try {
      const response = await getRideById(initialRide.id);
      if (response.error) throw response.error;
      if (response.data) setRide(response.data as unknown as RideParam);
    } catch (err) {
      console.error('Failed to refresh ride:', err);
    }
  }, [initialRide?.id]);

  const loadPassengers = useCallback(async () => {
    try {
      setError('');
      const response = await getTripsForRide(initialRide.id);
      if (response.error) throw response.error;
      setPassengers((response.data || []) as unknown as RawTrip[]);
    } catch (err: any) {
      setError(err?.message ? translateErrorMessage(err.message) : t('errorLoadPassengers'));
    } finally {
      setIsLoading(false);
    }
  }, [initialRide.id, t]);

  useFocusEffect(
    useCallback(() => {
      loadRide();
      loadPassengers();
    }, [loadRide, loadPassengers])
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={[styles.routeCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
      >
        <View style={styles.routeRow}>
          <View style={[styles.routeDot, { backgroundColor: theme.colors.lime }]} />
          <Text style={[styles.routeText, { color: theme.colors.textPrimary }]}>{ride.from_location}</Text>
        </View>
        <View style={[styles.routeLine, { backgroundColor: theme.colors.border }]} />
        <View style={styles.routeRow}>
          <View style={[styles.routeDot, { backgroundColor: theme.colors.error }]} />
          <Text style={[styles.routeText, { color: theme.colors.textPrimary }]}>{ride.to_location}</Text>
        </View>

        <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

        <View style={styles.metaRow}>
          <Text style={[styles.metaLabel, { color: theme.colors.textSecondary }]}>{t('departure')}</Text>
          <Text style={[styles.metaValue, { color: theme.colors.textPrimary }]}>
            {formatDate(ride.departure_time)}
          </Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={[styles.metaLabel, { color: theme.colors.textSecondary }]}>{t('pricePerSeat')}</Text>
          <Text style={[styles.metaValue, { color: theme.colors.textPrimary }]}>
            ${ride.price_per_seat.toFixed(2)}
          </Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={[styles.metaLabel, { color: theme.colors.textSecondary }]}>{t('seatsRemaining')}</Text>
          <Text style={[styles.metaValue, { color: theme.colors.textPrimary }]}>{ride.seats_available}</Text>
        </View>
      </View>

      <Text style={[styles.sectionLabel, { color: theme.colors.textPrimary }]}>
        {passengers.length > 0 ? t('passengersHeaderWithCount', { count: passengers.length }) : t('passengersHeader')}
      </Text>

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.lime} />
        </View>
      ) : error ? (
        <Text style={[styles.emptyText, { color: theme.colors.error }]}>{t('errorPrefix', { message: error })}</Text>
      ) : passengers.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyIcon}>🪑</Text>
          <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            {t('emptyPassengers')}
          </Text>
        </View>
      ) : (
        passengers.map((trip) => {
          const passengerName =
            [trip.passenger?.first_name, trip.passenger?.last_name].filter(Boolean).join(' ') ||
            t('defaultPassengerName');

          return (
            <View
              key={trip.id}
              style={[styles.passengerCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
            >
              <Avatar imageUri={trip.passenger?.avatar_url} name={passengerName} size={44} />
              <View style={styles.passengerInfo}>
                <Text style={[styles.passengerName, { color: theme.colors.textPrimary }]} numberOfLines={1}>
                  {passengerName}
                </Text>
                <Text style={[styles.passengerFare, { color: theme.colors.textSecondary }]}>
                  ${trip.final_price.toFixed(2)}
                </Text>
              </View>
              <View style={styles.passengerActions}>
                <View style={[styles.statusBadge, { backgroundColor: statusColor(theme, trip.status) + '20' }]}>
                  <Text style={[styles.statusText, { color: statusColor(theme, trip.status) }]}>
                    {statusLabel(trip.status, t)}
                  </Text>
                </View>
                {trip.status !== 'cancelled' && (
                  <TouchableOpacity
                    style={[styles.messageButton, { backgroundColor: theme.colors.lime + '20' }]}
                    onPress={() =>
                      navigation.navigate('Chat', {
                        tripId: trip.id,
                        participantName: passengerName,
                        participantAvatar: trip.passenger?.avatar_url ?? null,
                      })
                    }
                  >
                    <Text style={[styles.messageButtonText, { color: theme.colors.lime }]}>{t('message')}</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  routeCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginBottom: 24,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  routeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  routeText: {
    fontSize: 15,
    fontWeight: '700',
  },
  routeLine: {
    width: 2,
    height: 14,
    marginLeft: 3,
    marginVertical: 4,
  },
  divider: {
    height: 1,
    marginVertical: 14,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  metaLabel: {
    fontSize: 13,
  },
  metaValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  passengerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginBottom: 10,
  },
  passengerInfo: {
    flex: 1,
    marginLeft: 12,
  },
  passengerName: {
    fontSize: 14,
    fontWeight: '700',
  },
  passengerFare: {
    fontSize: 12,
    marginTop: 2,
  },
  passengerActions: {
    alignItems: 'flex-end',
    gap: 6,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  messageButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  messageButtonText: {
    fontSize: 11,
    fontWeight: '700',
  },
  centerContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 13,
    textAlign: 'center',
  },
});
