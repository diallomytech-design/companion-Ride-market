import React, { useState, useEffect, useCallback } from 'react';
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
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../theme/ThemeProvider';
import { useSessionStore } from '../../store/session.store';
import { getDriverIncomingOffers, acceptRideOffer, declineRideOffer } from '@companion/shared';

interface OfferItem {
  id: string;
  ride_id: string;
  passenger_id: string;
  num_passengers: number;
  status: string;
  ride: {
    origin: string;
    destination: string;
    departure_time: string;
    fare_per_seat: number;
  };
}

export function IncomingOffersScreen() {
  const theme = useTheme();
  const driverId = useSessionStore((s) => s.driverId);
  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [processingOfferId, setProcessingOfferId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadOffers();
    }, [driverId])
  );

  const loadOffers = async () => {
    try {
      setError('');
      if (!driverId) return;

      setIsLoading(true);
      const response = await getDriverIncomingOffers(driverId);
      if (response.error) throw response.error;
      setOffers(response.data || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load offers');
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await loadOffers();
    setIsRefreshing(false);
  };

  const handleAcceptOffer = async (offerId: string) => {
    setProcessingOfferId(offerId);
    try {
      const response = await acceptRideOffer(offerId);
      if (response.error) throw response.error;
      Alert.alert('Success', 'Offer accepted! A trip has been created.');
      await loadOffers();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to accept offer');
    } finally {
      setProcessingOfferId(null);
    }
  };

  const handleDeclineOffer = (offerId: string) => {
    Alert.alert(
      'Decline Offer',
      'Are you sure you want to decline this offer?',
      [
        { text: 'Keep Offer', style: 'cancel' },
        {
          text: 'Decline',
          style: 'destructive',
          onPress: async () => {
            setProcessingOfferId(offerId);
            try {
              const response = await declineRideOffer(offerId);
              if (response.error) throw response.error;
              await loadOffers();
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'Failed to decline offer');
            } finally {
              setProcessingOfferId(null);
            }
          },
        },
      ]
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderOffer = ({ item }: { item: OfferItem }) => (
    <View
      style={[
        styles.offerCard,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <View style={styles.offerHeader}>
        <View style={styles.offerInfo}>
          <Text style={[styles.routeText, { color: theme.colors.textPrimary }]}>
            {item.ride.origin} → {item.ride.destination}
          </Text>
          <Text style={[styles.timeText, { color: theme.colors.textSecondary }]}>
            {formatDate(item.ride.departure_time)}
          </Text>
        </View>
      </View>

      <View style={styles.offerDetails}>
        <View style={styles.detailItem}>
          <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
            Passengers
          </Text>
          <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
            {item.num_passengers}
          </Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.detailItem}>
          <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
            Total Fare
          </Text>
          <Text style={[styles.detailValue, { color: theme.colors.lime, fontWeight: '700' }]}>
            ${(item.num_passengers * item.ride.fare_per_seat).toFixed(2)}
          </Text>
        </View>
      </View>

      <View style={styles.actionContainer}>
        <TouchableOpacity
          onPress={() => handleDeclineOffer(item.id)}
          disabled={processingOfferId === item.id}
          style={[
            styles.declineButton,
            {
              borderColor: theme.colors.textSecondary,
              opacity: processingOfferId === item.id ? 0.6 : 1,
            },
          ]}
        >
          <Text style={[styles.declineButtonText, { color: theme.colors.textSecondary }]}>
            Decline
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => handleAcceptOffer(item.id)}
          disabled={processingOfferId === item.id}
          style={[
            styles.acceptButton,
            {
              backgroundColor: theme.colors.lime,
              opacity: processingOfferId === item.id ? 0.6 : 1,
            },
          ]}
        >
          {processingOfferId === item.id ? (
            <ActivityIndicator size="small" color="#1F1F1F" />
          ) : (
            <Text style={[styles.acceptButtonText, { color: '#1F1F1F' }]}>Accept</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  if (isLoading && offers.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.lime} />
        </View>
      </View>
    );
  }

  if (error && offers.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.centerContainer}>
          <Text style={[styles.errorText, { color: theme.colors.error }]}>Error: {error}</Text>
          <TouchableOpacity
            onPress={loadOffers}
            style={[styles.retryButton, { backgroundColor: theme.colors.lime }]}
          >
            <Text style={[styles.retryButtonText, { color: '#1F1F1F' }]}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (offers.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.centerContainer}>
          <Text style={styles.emptyIcon}>📬</Text>
          <Text style={[styles.emptyTitle, { color: theme.colors.textPrimary }]}>
            No Incoming Offers
          </Text>
          <Text style={[styles.emptySubtitle, { color: theme.colors.textSecondary }]}>
            When passengers book your rides, offers will appear here
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <FlatList
        data={offers}
        renderItem={renderOffer}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}
      />
    </View>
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
    paddingHorizontal: 20,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 12,
  },
  offerCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  offerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  offerInfo: {
    flex: 1,
  },
  routeText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  timeText: {
    fontSize: 13,
  },
  offerDetails: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    marginVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderTopColor: 'rgba(204, 255, 0, 0.1)',
    borderBottomColor: 'rgba(204, 255, 0, 0.1)',
  },
  detailItem: {
    flex: 1,
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  divider: {
    width: 1,
    backgroundColor: 'rgba(204, 255, 0, 0.2)',
  },
  actionContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  declineButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  declineButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  acceptButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  acceptButtonText: {
    fontSize: 14,
    fontWeight: '600',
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
