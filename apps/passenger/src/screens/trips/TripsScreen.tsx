import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  SectionList,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { useSessionStore } from '@/store/session.store';
import { ScreenContainer } from '@/components/ScreenContainer';
import {
  getUserTrips,
  cancelTrip,
  getCancellationPolicy,
  previewTripCancellation,
  hideTrip,
  PASSENGER_CANCELLATION_REASONS,
  getMyRideRequests,
  cancelRideRequest,
  getRideForBooking,
  getTripRecordingConsentStatus,
  respondToRecordingConsent,
  type RideRequest,
  type TripRecordingConsentStatus,
} from '@companion/shared';
import { CancellationReasonModal } from '@/components/CancellationReasonModal';
import { translateErrorMessage } from '@/i18n';

type TripStatus = 'pending' | 'confirmed' | 'ongoing' | 'completed' | 'cancelled';

// Raw shape returned by getUserTrips: a `trips` row joined with the `driver`
// (their own drivers row + linked users row) — field names match the real
// Postgres schema, not any display-friendly renaming.
interface RawTrip {
  id: string;
  reference_code: string;
  ride_id: string;
  from_location: string;
  to_location: string;
  departure_time: string | null;
  arrival_time: string | null;
  final_price: number;
  status: TripStatus;
  cancellation_reason: string | null;
  recording_consent_required: boolean | null;
  rating: number | null;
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

const UPCOMING_STATUSES = new Set<TripStatus>(['pending', 'confirmed', 'ongoing']);

function formatDateTime(dateString: string | null, t: TFunction) {
  if (!dateString) return t('timeTBD', { ns: 'trips' });
  return new Date(dateString).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function statusLabel(status: TripStatus, t: TFunction) {
  if (status === 'ongoing') return t('status.ongoing', { ns: 'trips' });
  if (status === 'confirmed') return t('status.confirmed', { ns: 'trips' });
  if (status === 'completed') return t('status.completed', { ns: 'trips' });
  if (status === 'cancelled') return t('status.cancelled', { ns: 'trips' });
  return t('status.pending', { ns: 'trips' });
}

function statusColor(theme: ReturnType<typeof useTheme>, status: TripStatus) {
  if (status === 'completed') return theme.colors.lime;
  if (status === 'ongoing') return theme.colors.warning;
  if (status === 'cancelled') return theme.colors.error;
  return theme.colors.textSecondary;
}

function requestStatusLabel(status: RideRequest['status'], t: TFunction) {
  if (status === 'fulfilled') return t('myRequests.status.fulfilled');
  if (status === 'cancelled') return t('myRequests.status.cancelled');
  if (status === 'expired') return t('myRequests.status.expired');
  return t('myRequests.status.open');
}

// Maps getRideForBooking's raw joined row into the shape
// PaymentConfirmationScreen expects (mirrors SearchResultsScreenEnhanced's
// toRideResult - same duplication precedent, pure display mapping rather
// than payment logic, since this screen already keeps its own local RawTrip
// type independent of shared types).
function toRideParam(ride: any, t: TFunction) {
  const driverName =
    [ride.driver?.user?.first_name, ride.driver?.user?.last_name].filter(Boolean).join(' ') ||
    t('defaultDriverName');
  return {
    id: ride.id,
    driverId: ride.driver?.id ?? '',
    driverName,
    driverRating: ride.driver?.rating ?? 0,
    driverAvatarUrl: ride.driver?.user?.avatar_url ?? null,
    fromLocation: ride.from_location,
    toLocation: ride.to_location,
    departureTime: ride.departure_time,
    pricePerSeat: ride.price_per_seat,
  };
}

function requestStatusColor(theme: ReturnType<typeof useTheme>, status: RideRequest['status']) {
  if (status === 'fulfilled') return theme.colors.lime;
  if (status === 'cancelled') return theme.colors.error;
  if (status === 'expired') return theme.colors.textSecondary;
  return theme.colors.warning;
}

export function TripsScreen({ navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('trips');
  const userId = useSessionStore((s) => s.userId);

  const [trips, setTrips] = useState<RawTrip[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [processingTripId, setProcessingTripId] = useState<string | null>(null);
  const [reasonModalTripId, setReasonModalTripId] = useState<string | null>(null);
  const [previewMessage, setPreviewMessage] = useState('');

  const [activeTab, setActiveTab] = useState<'trips' | 'requests'>('trips');
  const [myRequests, setMyRequests] = useState<RideRequest[]>([]);
  const [isLoadingRequests, setIsLoadingRequests] = useState(false);
  const [processingRequestId, setProcessingRequestId] = useState<string | null>(null);

  // Passenger-side half of the recording consent flow (v1 is driver-only
  // recording, but PA-involved trips still need BOTH parties' consent before
  // any recording happens - see 20240731000001_trip_recording_safety.sql).
  // Best-effort in v1: there's no realtime prompt, just an inline banner on
  // this screen - if the passenger never opens Trips before the driver
  // starts, recording simply doesn't happen for that trip, which is the
  // safe default, not a bug.
  const [consentStatusByTrip, setConsentStatusByTrip] = useState<Record<string, TripRecordingConsentStatus>>({});
  const [respondingConsentTripId, setRespondingConsentTripId] = useState<string | null>(null);

  const loadTrips = useCallback(async () => {
    if (!userId) return;
    try {
      setError('');
      setIsLoading(true);
      const response = await getUserTrips(userId);
      if (response.error) throw response.error;
      const loadedTrips = (response.data || []) as unknown as RawTrip[];
      setTrips(loadedTrips);

      const tripsNeedingConsentCheck = loadedTrips.filter(
        (trip) => UPCOMING_STATUSES.has(trip.status) && trip.recording_consent_required
      );
      const statusEntries = await Promise.all(
        tripsNeedingConsentCheck.map(async (trip) => {
          const { data } = await getTripRecordingConsentStatus(trip.id);
          return [trip.id, data] as const;
        })
      );
      setConsentStatusByTrip((prev) => {
        const next = { ...prev };
        for (const [tripId, status] of statusEntries) {
          if (status) next[tripId] = status;
        }
        return next;
      });
    } catch (err: any) {
      setError(err?.message ? translateErrorMessage(err.message) : t('errors.loadTrips'));
    } finally {
      setIsLoading(false);
    }
  }, [userId, t]);

  const handleRespondConsent = useCallback(async (tripId: string, granted: boolean) => {
    setRespondingConsentTripId(tripId);
    try {
      const { error } = await respondToRecordingConsent(tripId, granted);
      if (error) throw error;
      const { data } = await getTripRecordingConsentStatus(tripId);
      if (data) {
        setConsentStatusByTrip((prev) => ({ ...prev, [tripId]: data }));
      }
    } catch (err: any) {
      Alert.alert(t('error', { ns: 'common' }), err?.message || t('errors.respondFailed', { ns: 'recordingConsent' }));
    } finally {
      setRespondingConsentTripId(null);
    }
  }, [t]);

  const loadMyRequests = useCallback(async () => {
    if (!userId) return;
    setIsLoadingRequests(true);
    try {
      const response = await getMyRideRequests(userId);
      if (response.error) throw response.error;
      setMyRequests(response.data || []);
    } catch (err) {
      console.error('Load my ride requests error:', err);
    } finally {
      setIsLoadingRequests(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      loadTrips();
      loadMyRequests();
    }, [loadTrips, loadMyRequests])
  );

  const onRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([loadTrips(), loadMyRequests()]);
    setIsRefreshing(false);
  };

  const handleCancelRequest = useCallback((requestId: string) => {
    Alert.alert(
      t('myRequests.cancelAlert.title'),
      t('myRequests.cancelAlert.message'),
      [
        { text: t('myRequests.cancelAlert.dismiss'), style: 'cancel' },
        {
          text: t('myRequests.cancelAlert.confirm'),
          style: 'destructive',
          onPress: async () => {
            setProcessingRequestId(requestId);
            try {
              const response = await cancelRideRequest(requestId);
              if (response.error) throw response.error;
              await loadMyRequests();
            } catch (err: any) {
              Alert.alert(t('error', { ns: 'common' }), err?.message || t('myRequests.errors.cancelFailed'));
            } finally {
              setProcessingRequestId(null);
            }
          },
        },
      ]
    );
  }, [t, loadMyRequests]);

  const handleCancel = useCallback(async (tripId: string) => {
    const trip = trips.find((t) => t.id === tripId);
    const { data: policy } = await getCancellationPolicy();
    const preview = previewTripCancellation({
      departureTime: trip?.departure_time ?? null,
      finalPrice: trip?.final_price ?? 0,
      isDriver: false,
      policy,
    });
    setPreviewMessage(preview.message);
    setReasonModalTripId(tripId);
  }, [trips]);

  const handleConfirmCancel = async (reason: string) => {
    const tripId = reasonModalTripId;
    if (!tripId) return;
    setProcessingTripId(tripId);
    try {
      const response = await cancelTrip(tripId, reason);
      if (response.error) throw response.error;
      setReasonModalTripId(null);
      await loadTrips();
    } catch (err: any) {
      Alert.alert(t('error', { ns: 'common' }), err?.message ? translateErrorMessage(err.message) : t('errors.cancelTrip'));
    } finally {
      setProcessingTripId(null);
    }
  };

  const handleRate = useCallback((tripId: string, driverName: string) => {
    navigation.navigate('RatingScreen', { tripId, participantName: driverName, role: 'driver' });
  }, [navigation]);

  const handleRemove = useCallback((tripId: string) => {
    Alert.alert(
      t('removeTripAlert.title'),
      t('removeTripAlert.message'),
      [
        { text: t('removeTripAlert.cancel'), style: 'cancel' },
        {
          text: t('removeTripAlert.confirm'),
          style: 'destructive',
          onPress: async () => {
            setProcessingTripId(tripId);
            try {
              const response = await hideTrip(tripId);
              if (response.error) throw response.error;
              await loadTrips();
            } catch (err: any) {
              Alert.alert(t('error', { ns: 'common' }), err?.message ? translateErrorMessage(err.message) : t('errors.removeTrip'));
            } finally {
              setProcessingTripId(null);
            }
          },
        },
      ]
    );
  }, [loadTrips, t]);

  // Re-filtering/re-sorting the whole trip list on every render (including
  // renders triggered by unrelated state like processingTripId) gets more
  // expensive as trip history grows — memoized so it only recomputes when
  // the underlying trips actually change.
  const sections = useMemo(() => {
    const timestamp = (t: RawTrip) => new Date(t.departure_time || t.arrival_time || 0).getTime();

    const upcomingTrips = trips
      .filter((t) => UPCOMING_STATUSES.has(t.status))
      .sort((a, b) => timestamp(a) - timestamp(b));

    const pastTrips = trips
      .filter((t) => !UPCOMING_STATUSES.has(t.status))
      .sort((a, b) => timestamp(b) - timestamp(a));

    return [
      ...(upcomingTrips.length > 0 ? [{ title: t('sectionUpcoming'), data: upcomingTrips }] : []),
      ...(pastTrips.length > 0 ? [{ title: t('sectionPast'), data: pastTrips }] : []),
    ];
  }, [trips, t]);

  const renderTrip = useCallback(({ item }: { item: RawTrip }) => {
    const driverName =
      [item.driver?.user?.first_name, item.driver?.user?.last_name].filter(Boolean).join(' ') ||
      t('defaultDriverName');
    const isProcessing = processingTripId === item.id;

    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => navigation.navigate('TripDetailPassenger', { trip: item })}
        style={[styles.tripCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
      >
        <View style={styles.tripHeader}>
          {item.driver?.user?.avatar_url ? (
            <Image source={{ uri: item.driver.user.avatar_url }} style={styles.driverImage} />
          ) : (
            <View style={[styles.driverImage, styles.driverImagePlaceholder, { backgroundColor: theme.colors.lime + '30' }]}>
              <Text style={{ color: theme.colors.lime, fontWeight: '700' }}>
                {driverName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View style={styles.driverInfo}>
            <Text style={[styles.driverName, { color: theme.colors.textPrimary }]} numberOfLines={1}>
              {driverName}
            </Text>
            <Text style={[styles.timeText, { color: theme.colors.textSecondary }]}>
              {formatDateTime(item.departure_time, t)}
            </Text>
            <Text style={[styles.referenceCodeText, { color: theme.colors.textTertiary }]}>
              {item.reference_code}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusColor(theme, item.status) + '20' }]}>
            <Text style={[styles.statusText, { color: statusColor(theme, item.status) }]}>
              {statusLabel(item.status, t)}
            </Text>
          </View>
        </View>

        {item.status === 'cancelled' && item.cancellation_reason && (
          <Text style={[styles.cancellationReasonText, { color: theme.colors.textSecondary }]} numberOfLines={1}>
            {t('cancellationReasonPrefix', { reason: item.cancellation_reason })}
          </Text>
        )}

        <View
          style={[styles.routeSection, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}
        >
          <View style={styles.routePoint}>
            <View style={[styles.routeDot, { backgroundColor: theme.colors.lime }]} />
            <Text style={[styles.routeCity, { color: theme.colors.textPrimary }]} numberOfLines={1}>
              {item.from_location}
            </Text>
          </View>
          <View style={[styles.routeLine, { backgroundColor: theme.colors.border }]} />
          <View style={styles.routePoint}>
            <View style={[styles.routeDot, { backgroundColor: theme.colors.error }]} />
            <Text style={[styles.routeCity, { color: theme.colors.textPrimary }]} numberOfLines={1}>
              {item.to_location}
            </Text>
          </View>
        </View>

        {item.driver && (
          <Text style={[styles.vehicleText, { color: theme.colors.textSecondary }]}>
            {item.driver.vehicle_type} • {item.driver.license_plate}
          </Text>
        )}

        {UPCOMING_STATUSES.has(item.status) &&
          item.recording_consent_required &&
          consentStatusByTrip[item.id]?.my_status === 'pending' && (
            <View
              style={[
                styles.consentBanner,
                { backgroundColor: theme.colors.lime + '15', borderColor: theme.colors.lime + '40' },
              ]}
            >
              <Text style={[styles.consentBannerText, { color: theme.colors.textSecondary }]}>
                {t('banner', { ns: 'recordingConsent' })}
              </Text>
              <View style={styles.consentBannerRow}>
                <TouchableOpacity
                  onPress={() => handleRespondConsent(item.id, false)}
                  disabled={respondingConsentTripId === item.id}
                  style={[styles.consentDeclineButton, { borderColor: theme.colors.border }]}
                >
                  <Text style={[styles.consentDeclineButtonText, { color: theme.colors.textPrimary }]}>
                    {t('decline', { ns: 'recordingConsent' })}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleRespondConsent(item.id, true)}
                  disabled={respondingConsentTripId === item.id}
                  style={[styles.consentAllowButton, { backgroundColor: theme.colors.lime }]}
                >
                  {respondingConsentTripId === item.id ? (
                    <ActivityIndicator size="small" color="#1F1F1F" />
                  ) : (
                    <Text style={styles.consentAllowButtonText}>{t('allow', { ns: 'recordingConsent' })}</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}

        <View style={styles.footerRow}>
          <View>
            <Text style={[styles.priceLabel, { color: theme.colors.textSecondary }]}>{t('totalPaid')}</Text>
            <Text style={[styles.priceValue, { color: theme.colors.lime }]}>${item.final_price.toFixed(2)}</Text>
          </View>
          {item.status === 'completed' && item.rating ? (
            <Text style={[styles.ratingText, { color: theme.colors.textSecondary }]}>
              {t('youRated', { stars: '⭐'.repeat(item.rating) })}
            </Text>
          ) : null}
        </View>

        {UPCOMING_STATUSES.has(item.status) && (
          <TouchableOpacity
            onPress={() => handleCancel(item.id)}
            disabled={isProcessing}
            style={[styles.cancelButton, { borderColor: theme.colors.error, opacity: isProcessing ? 0.6 : 1 }]}
          >
            {isProcessing ? (
              <ActivityIndicator size="small" color={theme.colors.error} />
            ) : (
              <Text style={[styles.cancelButtonText, { color: theme.colors.error }]}>{t('cancelTrip')}</Text>
            )}
          </TouchableOpacity>
        )}

        {item.status === 'completed' && !item.rating && (
          <TouchableOpacity
            onPress={() => handleRate(item.id, driverName)}
            disabled={isProcessing}
            style={[styles.rateButton, { backgroundColor: theme.colors.lime, opacity: isProcessing ? 0.6 : 1 }]}
          >
            {isProcessing ? (
              <ActivityIndicator size="small" color="#1F1F1F" />
            ) : (
              <Text style={styles.rateButtonText}>{t('rateTrip')}</Text>
            )}
          </TouchableOpacity>
        )}

        {!UPCOMING_STATUSES.has(item.status) && (
          <TouchableOpacity
            onPress={() => handleRemove(item.id)}
            disabled={isProcessing}
            style={styles.removeButton}
          >
            <Text style={[styles.removeButtonText, { color: theme.colors.textTertiary }]}>{t('removeFromHistory')}</Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  }, [theme, t, processingTripId, navigation, handleCancel, handleRate, handleRemove, consentStatusByTrip, respondingConsentTripId, handleRespondConsent]);

  const renderRequest = useCallback(({ item }: { item: RideRequest }) => {
    const isProcessing = processingRequestId === item.id;

    return (
      <View style={[styles.tripCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        <View style={styles.tripHeader}>
          <View style={styles.driverInfo}>
            <Text style={[styles.timeText, { color: theme.colors.textSecondary }]}>
              {new Date(item.desired_departure_time).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              })}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {item.ride_type === 'private' && (
              <View style={[styles.statusBadge, { backgroundColor: theme.colors.lime + '20' }]}>
                <Text style={[styles.statusText, { color: theme.colors.lime }]}>
                  {t('myRequests.privateBadge')}
                </Text>
              </View>
            )}
            <View style={[styles.statusBadge, { backgroundColor: requestStatusColor(theme, item.status) + '20' }]}>
              <Text style={[styles.statusText, { color: requestStatusColor(theme, item.status) }]}>
                {requestStatusLabel(item.status, t)}
              </Text>
            </View>
          </View>
        </View>

        <View
          style={[styles.routeSection, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}
        >
          <View style={styles.routePoint}>
            <View style={[styles.routeDot, { backgroundColor: theme.colors.lime }]} />
            <Text style={[styles.routeCity, { color: theme.colors.textPrimary }]} numberOfLines={1}>
              {item.from_location}
            </Text>
          </View>
          <View style={[styles.routeLine, { backgroundColor: theme.colors.border }]} />
          <View style={styles.routePoint}>
            <View style={[styles.routeDot, { backgroundColor: theme.colors.error }]} />
            <Text style={[styles.routeCity, { color: theme.colors.textPrimary }]} numberOfLines={1}>
              {item.to_location}
            </Text>
          </View>
        </View>

        <View style={styles.footerRow}>
          <View>
            <Text style={[styles.priceLabel, { color: theme.colors.textSecondary }]}>
              {t('myRequests.maxPrice')}
            </Text>
            <Text style={[styles.priceValue, { color: theme.colors.lime }]}>
              ${item.max_price_per_seat.toFixed(2)}
            </Text>
          </View>
          <Text style={[styles.ratingText, { color: theme.colors.textSecondary }]}>
            {t('myRequests.seats', { count: item.seats_requested })}
          </Text>
        </View>

        {item.status === 'open' && (
          <TouchableOpacity
            onPress={() => handleCancelRequest(item.id)}
            disabled={isProcessing}
            style={[styles.cancelButton, { borderColor: theme.colors.error, opacity: isProcessing ? 0.6 : 1 }]}
          >
            {isProcessing ? (
              <ActivityIndicator size="small" color={theme.colors.error} />
            ) : (
              <Text style={[styles.cancelButtonText, { color: theme.colors.error }]}>
                {t('myRequests.cancelRequest')}
              </Text>
            )}
          </TouchableOpacity>
        )}

        {item.status === 'fulfilled' && (
          <TouchableOpacity
            onPress={async () => {
              if (item.ride_type === 'private') {
                setProcessingRequestId(item.id);
                try {
                  const { data: ride, error } = await getRideForBooking(item.fulfilled_by_ride_id!);
                  if (error || !ride) throw error || new Error('not found');
                  navigation.navigate('SearchTab', {
                    screen: 'PaymentConfirmation',
                    params: { ride: toRideParam(ride, t), seats: ride.seats_available },
                  });
                } catch {
                  Alert.alert(t('error', { ns: 'common' }), t('myRequests.errors.rideUnavailable'));
                } finally {
                  setProcessingRequestId(null);
                }
                return;
              }
              navigation.navigate('SearchTab', {
                screen: 'SearchResults',
                params: { from: item.from_location, to: item.to_location },
              });
            }}
            disabled={isProcessing}
            style={[styles.rateButton, { backgroundColor: theme.colors.lime, opacity: isProcessing ? 0.6 : 1 }]}
          >
            {isProcessing ? (
              <ActivityIndicator size="small" color="#1F1F1F" />
            ) : (
              <Text style={styles.rateButtonText}>
                {item.ride_type === 'private' ? t('myRequests.completeBooking') : t('myRequests.viewRide')}
              </Text>
            )}
          </TouchableOpacity>
        )}
      </View>
    );
  }, [theme, t, processingRequestId, navigation, handleCancelRequest]);

  if (isLoading && trips.length === 0) {
    return (
      <ScreenContainer edges={['top']}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.lime} />
        </View>
      </ScreenContainer>
    );
  }

  if (error && trips.length === 0) {
    return (
      <ScreenContainer edges={['top']}>
        <View style={styles.centerContainer}>
          <Text style={[styles.emptyText, { color: theme.colors.error }]}>{t('errorPrefix', { message: error })}</Text>
          <TouchableOpacity
            onPress={loadTrips}
            style={[styles.rateButton, { backgroundColor: theme.colors.lime, marginTop: 16, paddingHorizontal: 24 }]}
          >
            <Text style={styles.rateButtonText}>{t('retry')}</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['top']}>
      <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
        <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>{t('headerTitle')}</Text>
        <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
          {t('tripCount', { count: trips.length })}
        </Text>
      </View>

      <View style={styles.segmentedControl}>
        <TouchableOpacity
          style={[
            styles.segmentButton,
            activeTab === 'trips'
              ? { backgroundColor: theme.colors.lime }
              : { borderColor: theme.colors.border },
          ]}
          onPress={() => setActiveTab('trips')}
        >
          <Text
            style={[
              styles.segmentButtonText,
              { color: activeTab === 'trips' ? '#1F1F1F' : theme.colors.textSecondary },
            ]}
          >
            {t('headerTitle')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.segmentButton,
            activeTab === 'requests'
              ? { backgroundColor: theme.colors.lime }
              : { borderColor: theme.colors.border },
          ]}
          onPress={() => setActiveTab('requests')}
        >
          <Text
            style={[
              styles.segmentButtonText,
              { color: activeTab === 'requests' ? '#1F1F1F' : theme.colors.textSecondary },
            ]}
          >
            {t('myRequests.tabLabel')}
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'trips' ? (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          renderItem={renderTrip}
          renderSectionHeader={({ section }) => (
            <Text style={[styles.sectionHeader, { color: theme.colors.textPrimary }]}>{section.title}</Text>
          )}
          contentContainerStyle={styles.listContent}
          stickySectionHeadersEnabled={false}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={theme.colors.lime} />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>📭</Text>
              <Text style={[styles.emptyText, { color: theme.colors.textPrimary }]}>{t('emptyTitle')}</Text>
              <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
                {t('emptySubtitle')}
              </Text>
              <TouchableOpacity
                style={[styles.rateButton, { backgroundColor: theme.colors.lime, marginTop: 20, paddingHorizontal: 24 }]}
                onPress={() => navigation.navigate('SearchTab', { screen: 'Search' })}
              >
                <Text style={styles.rateButtonText}>{t('findARide')}</Text>
              </TouchableOpacity>
            </View>
          }
        />
      ) : isLoadingRequests && myRequests.length === 0 ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.lime} />
        </View>
      ) : (
        <FlatList
          data={myRequests}
          keyExtractor={(item) => item.id}
          renderItem={renderRequest}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={theme.colors.lime} />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🙋</Text>
              <Text style={[styles.emptyText, { color: theme.colors.textPrimary }]}>
                {t('myRequests.emptyTitle')}
              </Text>
              <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
                {t('myRequests.emptySubtitle')}
              </Text>
            </View>
          }
        />
      )}

      <CancellationReasonModal
        visible={!!reasonModalTripId}
        reasons={PASSENGER_CANCELLATION_REASONS}
        previewMessage={previewMessage}
        isSubmitting={processingTripId === reasonModalTripId}
        onClose={() => setReasonModalTripId(null)}
        onConfirm={handleConfirmCancel}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  segmentedControl: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 12,
    gap: 8,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
  },
  segmentButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexGrow: 1,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 10,
  },
  tripCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  tripHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  driverImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  driverImagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverInfo: {
    flex: 1,
    marginLeft: 12,
  },
  driverName: {
    fontSize: 14,
    fontWeight: '700',
  },
  timeText: {
    fontSize: 12,
    marginTop: 2,
  },
  referenceCodeText: {
    fontSize: 11,
    marginTop: 2,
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
  cancellationReasonText: {
    fontSize: 12,
    fontStyle: 'italic',
    marginBottom: 8,
  },
  routeSection: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    marginTop: 12,
  },
  routePoint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  routeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  routeCity: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  routeLine: {
    width: 2,
    height: 14,
    marginLeft: 3,
    marginVertical: 4,
  },
  vehicleText: {
    fontSize: 12,
    marginTop: 10,
  },
  consentBanner: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    marginTop: 12,
  },
  consentBannerText: {
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 10,
  },
  consentBannerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  consentDeclineButton: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  consentDeclineButtonText: {
    fontSize: 12,
    fontWeight: '700',
  },
  consentAllowButton: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
  },
  consentAllowButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 12,
  },
  priceLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  priceValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '600',
  },
  cancelButton: {
    marginTop: 14,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  rateButton: {
    marginTop: 14,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  rateButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  removeButton: {
    alignItems: 'center',
    paddingVertical: 10,
    marginTop: 4,
  },
  removeButtonText: {
    fontSize: 12,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 56,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 13,
    textAlign: 'center',
  },
});
