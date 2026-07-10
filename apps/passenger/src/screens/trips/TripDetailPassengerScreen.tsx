import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { useSessionStore } from '@/store/session.store';
import { ScreenContainer } from '@/components/ScreenContainer';
import { CancellationReasonModal } from '@/components/CancellationReasonModal';
import {
  getTripById,
  getTripsForRide,
  cancelTrip,
  getCancellationPolicy,
  previewTripCancellation,
  PASSENGER_CANCELLATION_REASONS,
} from '@companion/shared';
import { translateErrorMessage } from '@/i18n';

type TripStatus = 'pending' | 'confirmed' | 'ongoing' | 'completed' | 'cancelled';

// The full trip object passed via navigation params from TripsScreen — same
// shape as its RawTrip (a `trips` row joined with the driver's own drivers +
// users rows). Real column names, not display-friendly renaming.
interface TripParam {
  id: string;
  reference_code: string;
  ride_id: string;
  from_location: string;
  to_location: string;
  departure_time: string | null;
  final_price: number;
  status: TripStatus;
  cancellation_reason: string | null;
  driver: {
    vehicle_type: string;
    license_plate: string;
    rating: number;
    user: {
      first_name: string | null;
      last_name: string | null;
      avatar_url: string | null;
    } | null;
  } | null;
}

// Raw shape returned by getTripsForRide: every `trips` row sharing the same
// ride_id, joined with each row's own passenger (users row).
interface RawCoPassengerTrip {
  id: string;
  status: TripStatus;
  passenger: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
  } | null;
}

function formatDate(dateString: string | null, t: TFunction) {
  if (!dateString) return t('timeTBD');
  return new Date(dateString).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function statusLabel(status: TripStatus, t: TFunction) {
  if (status === 'ongoing') return t('status.ongoing');
  if (status === 'confirmed') return t('status.confirmed');
  if (status === 'completed') return t('status.completed');
  if (status === 'cancelled') return t('status.cancelled');
  return t('status.pending');
}

export function TripDetailPassengerScreen({ navigation, route }: any) {
  const theme = useTheme();
  const { t } = useTranslation('tripDetail');
  const initialTrip: TripParam = route?.params?.trip;
  const userId = useSessionStore((s) => s.userId);

  // Render the nav param immediately for instant paint, then replace it with
  // a fresh fetch by id on focus — the param alone would otherwise show a
  // stale status/cancellation-reason snapshot if the driver changed the trip
  // (e.g. cancelled it) while this screen is open.
  const [trip, setTrip] = useState<TripParam>(initialTrip);
  const [coPassengers, setCoPassengers] = useState<RawCoPassengerTrip[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCancelling, setIsCancelling] = useState(false);
  const [showReasonModal, setShowReasonModal] = useState(false);
  const [previewMessage, setPreviewMessage] = useState('');

  const loadTrip = useCallback(async () => {
    if (!initialTrip?.id) return;
    try {
      const response = await getTripById(initialTrip.id);
      if (response.error) throw response.error;
      if (response.data) setTrip(response.data as unknown as TripParam);
    } catch (err) {
      console.error('Failed to refresh trip:', err);
    }
  }, [initialTrip?.id]);

  const loadCoPassengers = useCallback(async () => {
    if (!trip?.ride_id) return;
    try {
      const response = await getTripsForRide(trip.ride_id);
      if (response.error) throw response.error;
      setCoPassengers((response.data || []) as unknown as RawCoPassengerTrip[]);
    } catch (err) {
      console.error('Failed to load co-passengers:', err);
    } finally {
      setIsLoading(false);
    }
  }, [trip?.ride_id]);

  useFocusEffect(
    useCallback(() => {
      loadTrip();
      loadCoPassengers();
    }, [loadTrip, loadCoPassengers])
  );

  if (!trip) {
    return (
      <ScreenContainer edges={['top']}>
        <View style={styles.centerContainer}>
          <Text style={{ color: theme.colors.textSecondary }}>{t('notFound')}</Text>
        </View>
      </ScreenContainer>
    );
  }

  const driverName =
    [trip.driver?.user?.first_name, trip.driver?.user?.last_name].filter(Boolean).join(' ') || t('defaultDriverName');
  const isUpcoming = trip.status === 'pending' || trip.status === 'confirmed' || trip.status === 'ongoing';

  const handleLeaveTrip = async () => {
    const { data: policy } = await getCancellationPolicy();
    const preview = previewTripCancellation({
      departureTime: trip.departure_time,
      finalPrice: trip.final_price,
      isDriver: false,
      policy,
    });
    setPreviewMessage(preview.message);
    setShowReasonModal(true);
  };

  const handleConfirmCancel = async (reason: string) => {
    setIsCancelling(true);
    try {
      const response = await cancelTrip(trip.id, reason);
      if (response.error) throw response.error;
      setShowReasonModal(false);
      navigation.goBack();
    } catch (err: any) {
      Alert.alert(t('alerts.errorTitle'), err?.message ? translateErrorMessage(err.message) : t('alerts.leaveTripErrorFallback'));
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <ScreenContainer edges={['top']}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={[styles.backButton, { color: theme.colors.textPrimary }]}>{t('back')}</Text>
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>{t('headerTitle')}</Text>
            <Text style={[styles.headerReferenceCode, { color: theme.colors.textSecondary }]}>
              {trip.reference_code}
            </Text>
          </View>
        </View>

        {/* Driver + route */}
        <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <View style={styles.driverSection}>
            {trip.driver?.user?.avatar_url ? (
              <Image source={{ uri: trip.driver.user.avatar_url }} style={styles.driverImage} />
            ) : (
              <View style={[styles.driverImage, styles.avatarPlaceholder, { backgroundColor: theme.colors.lime + '30' }]}>
                <Text style={{ color: theme.colors.lime, fontWeight: '700', fontSize: 18 }}>
                  {driverName.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={[styles.driverName, { color: theme.colors.textPrimary }]}>{driverName}</Text>
              {trip.driver && (
                <View style={styles.ratingRow}>
                  <Text style={styles.ratingStar}>⭐</Text>
                  <Text style={[styles.ratingText, { color: theme.colors.textSecondary }]}>
                    {trip.driver.rating.toFixed(1)}
                  </Text>
                </View>
              )}
            </View>
            <View style={[styles.statusBadge, { backgroundColor: theme.colors.lime }]}>
              <Text style={[styles.statusText, { color: '#1F1F1F' }]}>{statusLabel(trip.status, t)}</Text>
            </View>
          </View>

          {trip.status === 'cancelled' && trip.cancellation_reason && (
            <Text style={[styles.cancellationReasonText, { color: theme.colors.textSecondary }]}>
              {t('cancellationReasonPrefix', { reason: trip.cancellation_reason })}
            </Text>
          )}

          {trip.status !== 'cancelled' && (
            <TouchableOpacity
              style={[styles.messageDriverButton, { backgroundColor: theme.colors.lime + '20' }]}
              onPress={() =>
                navigation.navigate('MessagesTab', {
                  screen: 'Conversation',
                  params: {
                    tripId: trip.id,
                    participantName: driverName,
                    participantAvatar: trip.driver?.user?.avatar_url ?? null,
                  },
                })
              }
            >
              <Text style={[styles.messageDriverButtonText, { color: theme.colors.lime }]}>{t('messageDriver')}</Text>
            </TouchableOpacity>
          )}

          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

          <View style={styles.routeSection}>
            <View style={styles.routePoint}>
              <View style={[styles.routeDot, { backgroundColor: theme.colors.lime }]} />
              <View>
                <Text style={[styles.routeLabel, { color: theme.colors.textSecondary }]}>{t('routeFrom')}</Text>
                <Text style={[styles.routeCity, { color: theme.colors.textPrimary }]}>{trip.from_location}</Text>
              </View>
            </View>
            <View style={[styles.routeLine, { backgroundColor: theme.colors.border }]} />
            <View style={styles.routePoint}>
              <View style={[styles.routeDot, { backgroundColor: '#FF6B6B' }]} />
              <View>
                <Text style={[styles.routeLabel, { color: theme.colors.textSecondary }]}>{t('routeTo')}</Text>
                <Text style={[styles.routeCity, { color: theme.colors.textPrimary }]}>{trip.to_location}</Text>
              </View>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

          <View style={styles.infoGrid}>
            <View style={styles.infoItem}>
              <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>{t('departure')}</Text>
              <Text style={[styles.infoValue, { color: theme.colors.textPrimary }]}>
                {formatDate(trip.departure_time, t)}
              </Text>
            </View>
          </View>

          {trip.driver && (
            <View style={styles.infoGrid}>
              <View style={styles.infoItem}>
                <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>{t('vehicle')}</Text>
                <Text style={[styles.infoValue, { color: theme.colors.textPrimary }]}>{trip.driver.vehicle_type}</Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>{t('plate')}</Text>
                <Text style={[styles.infoValue, { color: theme.colors.textPrimary }]}>{trip.driver.license_plate}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Co-passengers */}
        <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]}>
            {coPassengers.length > 0 ? t('passengersHeaderWithCount', { count: coPassengers.length }) : t('passengersHeader')}
          </Text>

          {isLoading ? (
            <ActivityIndicator size="small" color={theme.colors.lime} />
          ) : (
            <View style={styles.passengersGrid}>
              {coPassengers.map((co) => {
                const isYou = co.passenger?.id === userId;
                const name =
                  [co.passenger?.first_name, co.passenger?.last_name].filter(Boolean).join(' ') || t('defaultPassengerName');

                return (
                  <View key={co.id} style={styles.passengerCard}>
                    <View style={styles.passengerImageContainer}>
                      {co.passenger?.avatar_url ? (
                        <Image source={{ uri: co.passenger.avatar_url }} style={styles.passengerImage} />
                      ) : (
                        <View style={[styles.passengerImage, styles.avatarPlaceholder, { backgroundColor: theme.colors.lime + '30' }]}>
                          <Text style={{ color: theme.colors.lime, fontWeight: '700' }}>
                            {name.charAt(0).toUpperCase()}
                          </Text>
                        </View>
                      )}
                      {isYou && (
                        <View style={[styles.selfBadge, { backgroundColor: theme.colors.lime }]}>
                          <Text style={styles.selfBadgeText}>{t('youBadge')}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.passengerName, { color: theme.colors.textPrimary }]} numberOfLines={1}>
                      {isYou ? t('you') : name}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        {/* Price */}
        <View style={[styles.card, { backgroundColor: theme.colors.lime }]}>
          <View style={styles.priceRow}>
            <Text style={[styles.priceLabel, { color: '#1F1F1F' }]}>{t('totalPaid')}</Text>
            <Text style={[styles.priceValue, { color: '#1F1F1F' }]}>${trip.final_price.toFixed(2)}</Text>
          </View>
        </View>

        {isUpcoming && (
          <View style={styles.actionContainer}>
            <TouchableOpacity
              style={[styles.leaveButton, { borderColor: '#FF6B6B', borderWidth: 2, opacity: isCancelling ? 0.6 : 1 }]}
              onPress={handleLeaveTrip}
              disabled={isCancelling}
            >
              {isCancelling ? (
                <ActivityIndicator size="small" color="#FF6B6B" />
              ) : (
                <Text style={[styles.leaveButtonText, { color: '#FF6B6B' }]}>{t('leaveTrip')}</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>

      <CancellationReasonModal
        visible={showReasonModal}
        reasons={PASSENGER_CANCELLATION_REASONS}
        previewMessage={previewMessage}
        isSubmitting={isCancelling}
        onClose={() => setShowReasonModal(false)}
        onConfirm={handleConfirmCancel}
      />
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
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  backButton: {
    fontSize: 14,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
  },
  headerReferenceCode: {
    fontSize: 12,
    marginTop: 2,
  },
  card: {
    marginHorizontal: 16,
    marginVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
  },
  driverSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  driverImage: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  avatarPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingStar: {
    fontSize: 14,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginLeft: 'auto',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  cancellationReasonText: {
    fontSize: 13,
    fontStyle: 'italic',
    marginBottom: 12,
  },
  messageDriverButton: {
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 4,
  },
  messageDriverButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  routeSection: {
    gap: 8,
    marginVertical: 12,
  },
  routePoint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  routeDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 4,
  },
  routeLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2,
  },
  routeCity: {
    fontSize: 14,
    fontWeight: '700',
  },
  routeLine: {
    height: 20,
    width: 2,
    marginLeft: 5,
  },
  infoGrid: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  infoItem: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  passengersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  passengerCard: {
    width: '31%',
    alignItems: 'center',
    paddingVertical: 12,
  },
  passengerImageContainer: {
    marginBottom: 8,
    position: 'relative',
  },
  passengerImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  selfBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  selfBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  passengerName: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  priceValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  actionContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  leaveButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  leaveButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  bottomSpacer: {
    height: 20,
  },
});
