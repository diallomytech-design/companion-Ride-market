import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SectionList,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useTheme } from '../../theme/ThemeProvider';
import { useSessionStore } from '../../store/session.store';
import {
  getDriverTrips,
  updateTripStatus,
  cancelTrip,
  previewTripCancellation,
  hideTrip,
  DRIVER_CANCELLATION_REASONS,
  getTripRecordingConsentStatus,
  respondToRecordingConsent,
  type TripStatus,
} from '@companion/shared';
import { Avatar } from '../../components/home/Avatar';
import { CancellationReasonModal } from '../../components/CancellationReasonModal';
import { RecordingConsentModal } from '../../components/RecordingConsentModal';
import { useTripRecording } from '../../hooks/useTripRecording';
import { translateErrorMessage } from '../../i18n';

// Raw shape returned by getDriverTrips: a `trips` row joined with its
// `passenger` (see supabase/migrations/20240703000001_initial_schema.sql and
// 20240703000002_offers_and_security.sql for the real column names).
interface RawTrip {
  id: string;
  reference_code: string;
  from_location: string;
  to_location: string;
  departure_time: string | null;
  arrival_time: string | null;
  final_price: number;
  status: TripStatus;
  cancellation_reason: string | null;
  rating: number | null;
  passenger_rating: number | null;
  passenger_review: string | null;
  recording_consent_required: boolean | null;
  passenger: {
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
  } | null;
}

const UPCOMING_STATUSES = new Set<TripStatus>(['pending', 'confirmed', 'ongoing']);

function formatDate(dateString: string | null, t: TFunction) {
  if (!dateString) return t('timeTBD', { ns: 'trips' });
  return new Date(dateString).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function statusColor(theme: ReturnType<typeof useTheme>, status: TripStatus) {
  if (status === 'completed') return theme.colors.lime;
  if (status === 'ongoing') return theme.colors.warning;
  if (status === 'cancelled') return theme.colors.error;
  return theme.colors.textSecondary;
}

function statusLabel(status: TripStatus, t: TFunction) {
  if (status === 'ongoing') return t('status.ongoing', { ns: 'trips' });
  if (status === 'confirmed') return t('status.confirmed', { ns: 'trips' });
  if (status === 'completed') return t('status.completed', { ns: 'trips' });
  if (status === 'cancelled') return t('status.cancelled', { ns: 'trips' });
  return t('status.pending', { ns: 'trips' });
}

export function TripsScreen({ navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('trips');
  const insets = useSafeAreaInsets();
  const driverId = useSessionStore((s) => s.driverId);
  const queryClient = useQueryClient();

  const [trips, setTrips] = useState<RawTrip[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [processingTripId, setProcessingTripId] = useState<string | null>(null);
  const [reasonModalTripId, setReasonModalTripId] = useState<string | null>(null);
  const [previewMessage, setPreviewMessage] = useState('');
  const [consentModalTrip, setConsentModalTrip] = useState<RawTrip | null>(null);
  const [isRespondingConsent, setIsRespondingConsent] = useState(false);
  const tripRecording = useTripRecording();

  // Shares one cache entry (queryKey ['driverTrips', driverId]) with
  // HomeScreen/EarningsScreen instead of each screen independently
  // re-querying the same trip history on every navigation.
  const loadTrips = useCallback(async () => {
    if (!driverId) return;
    try {
      setError('');
      setIsLoading(true);
      const response = await queryClient.fetchQuery({
        queryKey: ['driverTrips', driverId],
        queryFn: () => getDriverTrips(driverId),
        staleTime: 10_000,
      });
      if (response.error) throw response.error;
      setTrips((response.data || []) as unknown as RawTrip[]);
    } catch (err: any) {
      setError(err?.message ? translateErrorMessage(err.message) : t('errors.loadTrips'));
    } finally {
      setIsLoading(false);
    }
  }, [driverId, queryClient]);

  useFocusEffect(
    useCallback(() => {
      loadTrips();
    }, [loadTrips])
  );

  const onRefresh = async () => {
    setIsRefreshing(true);
    // Pull-to-refresh should always hit the network, not a cached response
    // from within the shared query's staleTime window.
    queryClient.invalidateQueries({ queryKey: ['driverTrips', driverId] });
    await loadTrips();
    setIsRefreshing(false);
  };

  const handleStatusChange = useCallback(async (tripId: string, status: TripStatus) => {
    setProcessingTripId(tripId);
    try {
      const response = await updateTripStatus(tripId, status);
      if (response.error) throw response.error;
      queryClient.invalidateQueries({ queryKey: ['driverTrips', driverId] });
      await loadTrips();
    } catch (err: any) {
      Alert.alert(t('error', { ns: 'common' }), err?.message ? translateErrorMessage(err.message) : t('errors.updateTrip'));
    } finally {
      setProcessingTripId(null);
    }
  }, [loadTrips, queryClient, driverId, t]);

  // v1 is driver-only recording (see useTripRecording.ts) - the consent
  // model still requires BOTH parties to grant on a PA-involved trip before
  // any recording happens, so this only turns the mic on when both sides
  // have actually responded 'granted'. If the passenger hasn't responded
  // yet by the time the driver starts the trip, the trip still starts
  // normally - it just isn't recorded, rather than blocking the ride itself
  // on a consent flow (never let a new feature complicate the core booking/
  // pickup flow).
  const startRecordingIfBothConsented = useCallback(async (tripId: string) => {
    const { data: status } = await getTripRecordingConsentStatus(tripId);
    if (status?.my_status === 'granted' && status?.other_party_status === 'granted') {
      await tripRecording.start();
    }
  }, [tripRecording]);

  const handleStartTrip = useCallback(async (trip: RawTrip) => {
    if (!trip.recording_consent_required) {
      await handleStatusChange(trip.id, 'ongoing');
      await tripRecording.start();
      return;
    }

    const { data: status } = await getTripRecordingConsentStatus(trip.id);
    if (!status || status.my_status === 'pending') {
      setConsentModalTrip(trip);
      return;
    }

    await handleStatusChange(trip.id, 'ongoing');
    if (status.my_status === 'granted') {
      await startRecordingIfBothConsented(trip.id);
    }
  }, [handleStatusChange, startRecordingIfBothConsented, tripRecording]);

  const handleCompleteTrip = useCallback(async (trip: RawTrip) => {
    await handleStatusChange(trip.id, 'completed');
    await tripRecording.stop(trip.id);
  }, [handleStatusChange, tripRecording]);

  const handleConsentAllow = useCallback(async () => {
    const trip = consentModalTrip;
    if (!trip) return;
    setIsRespondingConsent(true);
    try {
      const { error } = await respondToRecordingConsent(trip.id, true);
      if (error) throw error;
      setConsentModalTrip(null);
      await handleStatusChange(trip.id, 'ongoing');
      await startRecordingIfBothConsented(trip.id);
    } catch (err: any) {
      Alert.alert(t('error', { ns: 'common' }), err?.message || t('errors.respondFailed', { ns: 'recordingConsent' }));
    } finally {
      setIsRespondingConsent(false);
    }
  }, [consentModalTrip, handleStatusChange, startRecordingIfBothConsented, t]);

  const handleConsentDecline = useCallback(async () => {
    const trip = consentModalTrip;
    if (!trip) return;
    setIsRespondingConsent(true);
    try {
      const { error } = await respondToRecordingConsent(trip.id, false);
      if (error) throw error;
      setConsentModalTrip(null);
      await handleStatusChange(trip.id, 'ongoing');
    } catch (err: any) {
      Alert.alert(t('error', { ns: 'common' }), err?.message || t('errors.respondFailed', { ns: 'recordingConsent' }));
    } finally {
      setIsRespondingConsent(false);
    }
  }, [consentModalTrip, handleStatusChange, t]);

  const handleCancel = useCallback((tripId: string) => {
    const trip = trips.find((t) => t.id === tripId);
    const preview = previewTripCancellation({
      departureTime: trip?.departure_time ?? null,
      finalPrice: trip?.final_price ?? 0,
      isDriver: true,
      policy: null,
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
      queryClient.invalidateQueries({ queryKey: ['driverTrips', driverId] });
      await loadTrips();
    } catch (err: any) {
      Alert.alert(t('error', { ns: 'common' }), err?.message ? translateErrorMessage(err.message) : t('errors.cancelTrip'));
    } finally {
      setProcessingTripId(null);
    }
  };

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
              queryClient.invalidateQueries({ queryKey: ['driverTrips', driverId] });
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
  }, [loadTrips, queryClient, driverId, t]);

  const handleRatePassenger = useCallback((tripId: string, passengerName: string) => {
    navigation.navigate('RatePassengerScreen', { tripId, participantName: passengerName, role: 'passenger' });
  }, [navigation]);

  // Re-filtering/re-sorting the whole trip list on every render (including
  // renders triggered by unrelated state like processingTripId) gets more
  // expensive as trip history grows — memoized so it only recomputes when
  // the underlying trips actually change.
  const sections = useMemo(() => {
    const timestamp = (t: RawTrip) => new Date(t.departure_time || t.arrival_time || 0).getTime();

    // Soonest due first, since these haven't happened yet.
    const upcomingTrips = trips
      .filter((t) => UPCOMING_STATUSES.has(t.status))
      .sort((a, b) => timestamp(a) - timestamp(b));

    // Most recent first, since these are history.
    const pastTrips = trips
      .filter((t) => !UPCOMING_STATUSES.has(t.status))
      .sort((a, b) => timestamp(b) - timestamp(a));

    return [
      ...(upcomingTrips.length > 0 ? [{ title: t('sectionUpcoming'), data: upcomingTrips }] : []),
      ...(pastTrips.length > 0 ? [{ title: t('sectionPast'), data: pastTrips }] : []),
    ];
  }, [trips, t]);

  const renderTrip = useCallback(({ item }: { item: RawTrip }) => {
    const passengerName =
      [item.passenger?.first_name, item.passenger?.last_name].filter(Boolean).join(' ') ||
      t('defaultPassengerName');
    const isProcessing = processingTripId === item.id;

    return (
      <View
        style={[styles.tripCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
      >
        <View style={styles.tripHeader}>
          <Avatar imageUri={item.passenger?.avatar_url} name={passengerName} size={44} />
          <View style={styles.passengerInfo}>
            <Text style={[styles.passengerName, { color: theme.colors.textPrimary }]} numberOfLines={1}>
              {passengerName}
            </Text>
            <Text style={[styles.timeText, { color: theme.colors.textSecondary }]}>
              {formatDate(item.departure_time, t)}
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
          style={[
            styles.routeSection,
            { backgroundColor: theme.colors.surfaceElevated, borderColor: theme.colors.border },
          ]}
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
            <Text style={[styles.priceLabel, { color: theme.colors.textSecondary }]}>{t('fare')}</Text>
            <Text style={[styles.priceValue, { color: theme.colors.lime }]}>
              ${item.final_price.toFixed(2)}
            </Text>
          </View>
          {item.status === 'completed' && item.rating ? (
            <Text style={[styles.ratingText, { color: theme.colors.textSecondary }]}>
              ★ {item.rating.toFixed(1)}
            </Text>
          ) : null}
        </View>

        {(item.status === 'confirmed' || item.status === 'ongoing') && (
          <View style={styles.actionRow}>
            <TouchableOpacity
              onPress={() => handleCancel(item.id)}
              disabled={isProcessing}
              style={[styles.cancelButton, { borderColor: theme.colors.error, opacity: isProcessing ? 0.6 : 1 }]}
            >
              <Text style={[styles.cancelButtonText, { color: theme.colors.error }]}>{t('cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() =>
                item.status === 'confirmed' ? handleStartTrip(item) : handleCompleteTrip(item)
              }
              disabled={isProcessing}
              style={[styles.primaryButton, { backgroundColor: theme.colors.lime, opacity: isProcessing ? 0.6 : 1 }]}
            >
              {isProcessing ? (
                <ActivityIndicator size="small" color="#1F1F1F" />
              ) : (
                <Text style={styles.primaryButtonText}>
                  {item.status === 'confirmed' ? t('startTrip') : t('completeTrip')}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {item.status === 'completed' && !item.passenger_rating && (
          <TouchableOpacity
            onPress={() => handleRatePassenger(item.id, passengerName)}
            disabled={isProcessing}
            style={[styles.primaryButton, { backgroundColor: theme.colors.lime, marginTop: 12, opacity: isProcessing ? 0.6 : 1 }]}
          >
            <Text style={styles.primaryButtonText}>{t('ratePassenger')}</Text>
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
      </View>
    );
  }, [theme, t, processingTripId, handleCancel, handleStartTrip, handleCompleteTrip, handleRemove, handleRatePassenger]);

  if (isLoading && trips.length === 0) {
    return (
      <View style={[styles.container, styles.centerContainer, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.lime} />
      </View>
    );
  }

  if (error && trips.length === 0) {
    return (
      <View style={[styles.container, styles.centerContainer, { backgroundColor: theme.colors.background }]}>
        <Text style={[styles.errorText, { color: theme.colors.error }]}>{t('errorPrefix', { message: error })}</Text>
        <TouchableOpacity onPress={loadTrips} style={[styles.retryButton, { backgroundColor: theme.colors.lime }]}>
          <Text style={styles.retryButtonText}>{t('retry')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
        <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>{t('headerTitle')}</Text>
        <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
          {t('tripCount', { count: trips.length })}
        </Text>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={renderTrip}
        renderSectionHeader={({ section }) => (
          <Text style={[styles.sectionHeader, { color: theme.colors.textPrimary }]}>
            {section.title}
          </Text>
        )}
        contentContainerStyle={styles.listContent}
        stickySectionHeadersEnabled={false}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={theme.colors.lime} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📭</Text>
            <Text style={[styles.emptyTitle, { color: theme.colors.textPrimary }]}>{t('emptyTitle')}</Text>
            <Text style={[styles.emptySubtitle, { color: theme.colors.textSecondary }]}>
              {t('emptySubtitle')}
            </Text>
          </View>
        }
      />

      <CancellationReasonModal
        visible={!!reasonModalTripId}
        reasons={DRIVER_CANCELLATION_REASONS}
        previewMessage={previewMessage}
        isSubmitting={processingTripId === reasonModalTripId}
        onClose={() => setReasonModalTripId(null)}
        onConfirm={handleConfirmCancel}
      />

      <RecordingConsentModal
        visible={!!consentModalTrip}
        fromLocation={consentModalTrip?.from_location ?? ''}
        toLocation={consentModalTrip?.to_location ?? ''}
        isSubmitting={isRespondingConsent}
        onAllow={handleConsentAllow}
        onDecline={handleConsentDecline}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 4,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 20,
    marginBottom: 12,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexGrow: 1,
  },
  tripCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  tripHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  passengerInfo: {
    flex: 1,
    marginLeft: 12,
  },
  passengerName: {
    fontSize: 15,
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
    borderRadius: 12,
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
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  routeLine: {
    width: 2,
    height: 14,
    marginLeft: 3,
    marginVertical: 4,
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
    fontSize: 13,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  primaryButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryButtonText: {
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
  errorText: {
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'center',
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F1F1F',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 56,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
});
