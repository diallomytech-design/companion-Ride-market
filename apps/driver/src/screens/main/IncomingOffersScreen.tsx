import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme/ThemeProvider';
import { useSessionStore } from '../../store/session.store';
import {
  getDriverIncomingOffers,
  acceptRideOffer,
  declineRideOffer,
  getOpenRideRequests,
  createRide,
  fulfillRideRequest,
  supabase,
  type OpenRideRequest,
} from '@companion/shared';
import { OfferCard, type OfferCardData } from '../../components/offers/OfferCard';
import { RideRequestCard } from '../../components/offers/RideRequestCard';
import { Toast } from '../../components/Toast';
import { toCardData, type RawOffer } from '../../utils/offerMapping';
import { translateErrorMessage } from '../../i18n';

export function IncomingOffersScreen({ navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('incomingOffers');
  const insets = useSafeAreaInsets();
  const driverId = useSessionStore((s) => s.driverId);
  const queryClient = useQueryClient();
  const [offers, setOffers] = useState<OfferCardData[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [processingOfferId, setProcessingOfferId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'offers' | 'requests'>('offers');
  const [processingRequestId, setProcessingRequestId] = useState<string | null>(null);
  // Reject on a private request is a local dismissal, not a server-side
  // decline: the request is broadcast to every driver (not driver-specific),
  // so one driver rejecting shouldn't close it off to everyone else - it
  // just clears the card from this driver's list for this session.
  const [dismissedRequestIds, setDismissedRequestIds] = useState<Set<string>>(new Set());

  const {
    data: openRequestsResponse,
    isLoading: isLoadingRequests,
    refetch: refetchRequests,
  } = useQuery({
    queryKey: ['openRideRequests'],
    queryFn: () => getOpenRideRequests(),
    staleTime: 30_000,
  });
  const openRequests = (openRequestsResponse?.data ?? []).filter(
    (r: OpenRideRequest) => !dismissedRequestIds.has(r.id)
  );

  // null until the first successful load — used to distinguish "genuinely new
  // offer arrived" from "this is just the initial render of existing offers."
  const knownOfferIdsRef = useRef<Set<string> | null>(null);

  // Same query key as HomeScreen's popup queue — react-query dedupes the
  // underlying fetch and shares one cache entry between both tab screens
  // instead of each independently re-fetching the same data.
  const {
    data: offersResponse,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['driverOffers', driverId],
    queryFn: () => getDriverIncomingOffers(driverId!),
    enabled: !!driverId,
    staleTime: 10_000,
  });

  const error = queryError
    ? translateErrorMessage((queryError as Error).message)
    : offersResponse?.error
      ? t('errorLoadOffers')
      : '';

  useEffect(() => {
    if (!offersResponse || offersResponse.error || !offersResponse.data) return;
    const raw = offersResponse.data as unknown as RawOffer[];
    const mapped = raw.map(toCardData);

    const knownIds = knownOfferIdsRef.current;
    if (knownIds) {
      const newOffers = mapped.filter((o) => !knownIds.has(o.id));
      if (newOffers.length > 0) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setToastMessage(
          newOffers.length === 1
            ? t('toastNewOfferFrom', { name: newOffers[0].passengerName })
            : t('toastNewOffersCount', { count: newOffers.length })
        );
        setToastVisible(true);
      }
    }
    knownOfferIdsRef.current = new Set(mapped.map((o) => o.id));

    setOffers(mapped);
  }, [offersResponse, t]);

  const invalidateOffers = useCallback(() => {
    if (!driverId) return;
    queryClient.invalidateQueries({ queryKey: ['driverOffers', driverId] });
  }, [driverId, queryClient]);

  // Live updates: reflect new offers, and offers resolved through any other
  // path (e.g. the passenger cancelling), without waiting on focus/pull-to-refresh.
  useEffect(() => {
    if (!driverId) return;
    const channel = supabase
      .channel(`incoming-offers-${driverId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ride_offers', filter: `driver_id=eq.${driverId}` },
        invalidateOffers
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [driverId, invalidateOffers]);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([refetch(), refetchRequests()]);
    setIsRefreshing(false);
  };

  const handlePostForRequest = (request: OpenRideRequest) => {
    navigation.navigate('PostRide', {
      fulfillingRequestId: request.id,
      from: request.from_location,
      to: request.to_location,
      desiredDepartureTime: request.desired_departure_time,
      seats: request.seats_requested,
    });
  };

  // Private requests skip PostRideScreen entirely - accepting directly posts
  // a ride at the passenger's stated max_price_per_seat and the seat count
  // the driver just confirmed on the card (their real vehicle capacity),
  // then links it via fulfillRideRequest exactly like the "post a ride"
  // path does. No separate form: accepting the request's terms as-is is the
  // whole point of a private request, not a negotiation.
  const handleAcceptRequest = async (request: OpenRideRequest, seats: number) => {
    if (!driverId) return;
    setProcessingRequestId(request.id);
    try {
      const departure = new Date(request.desired_departure_time);
      const arrival = new Date(departure.getTime() + 3600000);
      const price = request.max_price_per_seat;

      const rideResponse = await createRide(driverId, {
        from_location: request.from_location,
        to_location: request.to_location,
        departure_time: departure.toISOString(),
        arrival_time: arrival.toISOString(),
        seats_available: seats,
        price_per_seat: price,
        base_price: price * 1.2,
        comfort_level: 'economy',
        amenities: [],
      });
      if (rideResponse.error) throw rideResponse.error;

      const fulfillResponse = await fulfillRideRequest(request.id, rideResponse.data!.id);
      if (fulfillResponse.error) throw fulfillResponse.error;

      Alert.alert(t('driverRequests.acceptedTitle'), t('driverRequests.acceptedMessage'));
      refetchRequests();
    } catch (err: any) {
      Alert.alert(
        t('error', { ns: 'common' }),
        err?.message ? translateErrorMessage(err.message) : t('driverRequests.acceptError')
      );
    } finally {
      setProcessingRequestId(null);
    }
  };

  const handleRejectRequest = (requestId: string) => {
    setDismissedRequestIds((prev) => new Set(prev).add(requestId));
  };

  const handleAcceptOffer = async (offerId: string) => {
    setProcessingOfferId(offerId);
    try {
      const response = await acceptRideOffer(offerId);
      if (response.error) throw response.error;
      Alert.alert(t('alerts.offerAcceptedTitle', { ns: 'home' }), t('alerts.offerAcceptedMessage', { ns: 'home' }));
      invalidateOffers();
    } catch (err: any) {
      Alert.alert(t('error', { ns: 'common' }), err?.message ? translateErrorMessage(err.message) : t('alerts.acceptOfferError', { ns: 'home' }));
    } finally {
      setProcessingOfferId(null);
    }
  };

  const handleDeclineOffer = async (offerId: string) => {
    setProcessingOfferId(offerId);
    try {
      const response = await declineRideOffer(offerId);
      if (response.error) throw response.error;
      invalidateOffers();
    } catch (err: any) {
      Alert.alert(t('error', { ns: 'common' }), err?.message ? translateErrorMessage(err.message) : t('alerts.declineOfferError', { ns: 'home' }));
    } finally {
      setProcessingOfferId(null);
    }
  };

  if (activeTab === 'offers' && isLoading && offers.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.lime} />
        </View>
      </View>
    );
  }

  if (activeTab === 'offers' && error && offers.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.centerContainer}>
          <Text style={[styles.errorText, { color: theme.colors.error }]}>{t('errorPrefix', { message: error })}</Text>
          <TouchableOpacity
            onPress={() => refetch()}
            style={[styles.retryButton, { backgroundColor: theme.colors.lime }]}
          >
            <Text style={styles.retryButtonText}>{t('retry')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Toast
        message={toastMessage}
        visible={toastVisible}
        onHide={() => setToastVisible(false)}
      />
      <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
        <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
          {t('headerTitle')}
        </Text>
        {activeTab === 'offers' && offers.length > 0 ? (
          <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
            {t('pendingCount', { count: offers.length })}
          </Text>
        ) : null}
      </View>

      <View style={styles.segmentedControl}>
        <TouchableOpacity
          style={[
            styles.segmentButton,
            activeTab === 'offers'
              ? { backgroundColor: theme.colors.lime }
              : { borderColor: theme.colors.border },
          ]}
          onPress={() => setActiveTab('offers')}
        >
          <Text
            style={[
              styles.segmentButtonText,
              { color: activeTab === 'offers' ? '#1F1F1F' : theme.colors.textSecondary },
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
            {t('driverRequests.tabLabel')}
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'offers' ? (
        offers.length === 0 ? (
          <View style={styles.centerContainer}>
            <Text style={styles.emptyIcon}>📬</Text>
            <Text style={[styles.emptyTitle, { color: theme.colors.textPrimary }]}>
              {t('emptyTitle')}
            </Text>
            <Text style={[styles.emptySubtitle, { color: theme.colors.textSecondary }]}>
              {t('emptySubtitle')}
            </Text>
          </View>
        ) : (
          <FlatList
            data={offers}
            renderItem={({ item }) => (
              <OfferCard
                offer={item}
                isProcessing={processingOfferId === item.id}
                onAccept={() => handleAcceptOffer(item.id)}
                onDecline={() => handleDeclineOffer(item.id)}
              />
            )}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={onRefresh}
                tintColor={theme.colors.lime}
              />
            }
          />
        )
      ) : isLoadingRequests && openRequests.length === 0 ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.lime} />
        </View>
      ) : openRequests.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyIcon}>🙋</Text>
          <Text style={[styles.emptyTitle, { color: theme.colors.textPrimary }]}>
            {t('driverRequests.emptyTitle')}
          </Text>
          <Text style={[styles.emptySubtitle, { color: theme.colors.textSecondary }]}>
            {t('driverRequests.emptySubtitle')}
          </Text>
        </View>
      ) : (
        <FlatList
          data={openRequests}
          renderItem={({ item }) => (
            <RideRequestCard
              request={item}
              isProcessing={processingRequestId === item.id}
              onPostRide={() => handlePostForRequest(item)}
              onAccept={(seats) => handleAcceptRequest(item, seats)}
              onReject={() => handleRejectRequest(item.id)}
            />
          )}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              tintColor={theme.colors.lime}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  segmentedControl: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 12,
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
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  separator: {
    height: 12,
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
  emptyIcon: {
    fontSize: 60,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
