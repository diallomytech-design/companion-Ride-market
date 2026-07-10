import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, ScrollView, RefreshControl, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme/ThemeProvider';
import { useSessionStore } from '../../store/session.store';
import { useProfilePictureUpload } from '../../hooks/useProfilePictureUpload';
import {
  getDriverProfile,
  getDriverTrips,
  getDriverIncomingOffers,
  acceptRideOffer,
  declineRideOffer,
  getCityDemand,
  supabase,
  type Trip,
} from '@companion/shared';
import { toCardData, type RawOffer } from '../../utils/offerMapping';
import type { OfferCardData } from '../../components/offers/OfferCard';

import { HomeHeader } from '../../components/home/HomeHeader';
import { OnlineToggle } from '../../components/home/OnlineToggle';
import { StatsCard } from '../../components/home/StatsCard';
import { HotCitiesCard } from '../../components/home/HotCitiesCard';
import { UpcomingTripsSection } from '../../components/home/UpcomingTripsSection';
import { RecentActivitySection } from '../../components/home/RecentActivitySection';
import { IncomingOfferPopup } from '../../components/home/IncomingOfferPopup';

const UPCOMING_STATUSES = new Set(['pending', 'confirmed', 'ongoing']);
const RECENT_STATUSES = new Set(['completed', 'cancelled']);

export function HomeScreen() {
  const theme = useTheme();
  const { t } = useTranslation('home');
  const navigation = useNavigation<any>();

  const firstName = useSessionStore((s) => s.firstName);
  const avatarUri = useSessionStore((s) => s.avatarUri);
  const driverId = useSessionStore((s) => s.driverId);

  const { isUploading, pickAndUploadPhoto } = useProfilePictureUpload();

  const [isOnline, setIsOnline] = useState(false);
  const [verified, setVerified] = useState(false);
  const [rating, setRating] = useState(0);
  const [totalTrips, setTotalTrips] = useState(0);
  const [acceptanceRate, setAcceptanceRate] = useState(0);
  const [totalEarnings, setTotalEarnings] = useState(0);
  const [upcomingTrips, setUpcomingTrips] = useState<Trip[]>([]);
  const [recentTrips, setRecentTrips] = useState<Trip[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [offerQueue, setOfferQueue] = useState<OfferCardData[]>([]);
  const [isProcessingOffer, setIsProcessingOffer] = useState(false);
  const knownOfferIdsRef = useRef<Set<string> | null>(null);
  const queryClient = useQueryClient();

  const { data: offersResponse } = useQuery({
    queryKey: ['driverOffers', driverId],
    queryFn: () => getDriverIncomingOffers(driverId!),
    enabled: isOnline && !!driverId,
    staleTime: 10_000,
  });

  // Not per-driver data - every driver sees the same city counts - so this
  // isn't gated on driverId/isOnline the way the offers query above is, and
  // uses a longer staleTime since it's a coarse demand snapshot, not
  // real-time.
  const { data: cityDemandResponse, isLoading: isCityDemandLoading } = useQuery({
    queryKey: ['cityDemand'],
    queryFn: () => getCityDemand(),
    staleTime: 5 * 60_000,
  });

  const invalidateOffers = useCallback(() => {
    if (!driverId) return;
    queryClient.invalidateQueries({ queryKey: ['driverOffers', driverId] });
  }, [driverId, queryClient]);

  useEffect(() => {
    if (!offersResponse || offersResponse.error || !offersResponse.data) return;
    const mapped = (offersResponse.data as unknown as RawOffer[]).map(toCardData);

    const knownIds = knownOfferIdsRef.current;
    if (knownIds) {
      const hasNewOffer = mapped.some((o) => !knownIds.has(o.id));
      if (hasNewOffer) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    }
    knownOfferIdsRef.current = new Set(mapped.map((o) => o.id));

    setOfferQueue(mapped);
  }, [offersResponse]);

  const loadData = useCallback(async () => {
    if (!driverId) return;

    const [profileRes, tripsRes] = await Promise.all([
      getDriverProfile(driverId),
      // Shared cache entry (queryKey ['driverTrips', driverId]) with
      // TripsScreen/EarningsScreen — navigating between them within the
      // staleTime window reuses one fetch instead of each screen re-querying
      // the same trip history independently.
      queryClient.fetchQuery({
        queryKey: ['driverTrips', driverId],
        queryFn: () => getDriverTrips(driverId),
        staleTime: 10_000,
      }),
    ]);

    if (profileRes.data) {
      setVerified(profileRes.data.verified);
      setRating(profileRes.data.rating);
      setTotalTrips(profileRes.data.total_trips);
      setAcceptanceRate(profileRes.data.acceptance_rate);
    }

    if (tripsRes.data) {
      const trips = tripsRes.data as unknown as Trip[];
      const completed = trips.filter((t) => t.status === 'completed');
      const earnings = completed.reduce((sum, t) => sum + (t.final_price || 0), 0);
      setTotalEarnings(earnings);

      setUpcomingTrips(trips.filter((t) => UPCOMING_STATUSES.has(t.status)));
      setRecentTrips(trips.filter((t) => RECENT_STATUSES.has(t.status)));
    }
  }, [driverId]);

  useFocusEffect(
    useCallback(() => {
      setIsLoading(true);
      loadData().finally(() => setIsLoading(false));
    }, [loadData])
  );

  // Only look for incoming offers while the driver is online — going offline
  // clears the queue and drops the subscription rather than leaving it running.
  // The query itself is fetched by react-query (gated on `enabled` above);
  // this effect only owns the realtime subscription that invalidates it.
  useEffect(() => {
    if (!isOnline || !driverId) {
      setOfferQueue([]);
      knownOfferIdsRef.current = null;
      return;
    }

    const channel = supabase
      .channel(`home-incoming-offers-${driverId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ride_offers', filter: `driver_id=eq.${driverId}` },
        invalidateOffers
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isOnline, driverId, invalidateOffers]);

  const handleAcceptOffer = async (offerId: string) => {
    setIsProcessingOffer(true);
    try {
      const response = await acceptRideOffer(offerId);
      if (response.error) throw response.error;
      Alert.alert(t('alerts.offerAcceptedTitle'), t('alerts.offerAcceptedMessage'));
      invalidateOffers();
    } catch (err: any) {
      Alert.alert(t('error', { ns: 'common' }), err?.message || t('alerts.acceptOfferError'));
    } finally {
      setIsProcessingOffer(false);
    }
  };

  const handleDeclineOffer = async (offerId: string) => {
    setIsProcessingOffer(true);
    try {
      const response = await declineRideOffer(offerId);
      if (response.error) throw response.error;
      invalidateOffers();
    } catch (err: any) {
      Alert.alert(t('error', { ns: 'common' }), err?.message || t('alerts.declineOfferError'));
    } finally {
      setIsProcessingOffer(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadData();
    setIsRefreshing(false);
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.lime} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={theme.colors.lime}
          />
        }
      >
        <HomeHeader
          driverName={firstName || t('header.defaultName')}
          avatarUri={avatarUri}
          verified={verified}
          onAvatarPress={isUploading ? undefined : pickAndUploadPhoto}
          onNotificationPress={() => navigation.navigate('Profile')}
        />

        <View style={styles.section}>
          <OnlineToggle isOnline={isOnline} onToggle={() => setIsOnline((prev) => !prev)} />
        </View>

        <StatsCard
          totalEarnings={totalEarnings}
          totalTrips={totalTrips}
          rating={rating}
          acceptanceRate={acceptanceRate}
          onPress={() => navigation.navigate('Performance')}
        />

        <HotCitiesCard
          demand={cityDemandResponse?.data ?? []}
          isLoading={isCityDemandLoading}
        />

        <UpcomingTripsSection
          trips={upcomingTrips}
          onTripPress={() => navigation.navigate('Trips')}
          onViewAllPress={() => navigation.navigate('Trips')}
        />

        <RecentActivitySection
          trips={recentTrips}
          onTripPress={() => navigation.navigate('Trips')}
        />
      </ScrollView>

      <IncomingOfferPopup
        offer={offerQueue[0] || null}
        queueLength={offerQueue.length}
        isProcessing={isProcessingOffer}
        onAccept={() => offerQueue[0] && handleAcceptOffer(offerQueue[0].id)}
        onDecline={() => offerQueue[0] && handleDeclineOffer(offerQueue[0].id)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  section: {
    paddingHorizontal: 20,
  },
});
