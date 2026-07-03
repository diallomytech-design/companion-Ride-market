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
import { getDriverRides, cancelRide } from '@companion/shared';

interface RideItem {
  id: string;
  origin: string;
  destination: string;
  departure_time: string;
  available_seats: number;
  fare_per_seat: number;
  status: string;
}

export function MyRidesScreen() {
  const theme = useTheme();
  const driverId = useSessionStore((s) => s.driverId);
  const [rides, setRides] = useState<RideItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      loadRides();
    }, [driverId])
  );

  const loadRides = async () => {
    try {
      setError('');
      if (!driverId) return;

      setIsLoading(true);
      const response = await getDriverRides(driverId);
      if (response.error) throw response.error;
      setRides(response.data || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load rides');
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await loadRides();
    setIsRefreshing(false);
  };

  const handleCancelRide = (rideId: string) => {
    Alert.alert(
      'Cancel Ride',
      'Are you sure you want to cancel this ride? Passengers will be notified.',
      [
        { text: 'Keep Ride', style: 'cancel' },
        {
          text: 'Cancel Ride',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await cancelRide(rideId);
              if (response.error) throw response.error;
              await loadRides();
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'Failed to cancel ride');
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

  const renderRide = ({ item }: { item: RideItem }) => (
    <View
      style={[
        styles.rideCard,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <View style={styles.rideHeader}>
        <View style={styles.rideInfo}>
          <Text style={[styles.routeText, { color: theme.colors.textPrimary }]}>
            {item.origin} → {item.destination}
          </Text>
          <Text style={[styles.timeText, { color: theme.colors.textSecondary }]}>
            {formatDate(item.departure_time)}
          </Text>
        </View>
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor:
                item.status === 'active'
                  ? theme.colors.lime + '30'
                  : theme.colors.textSecondary + '20',
            },
          ]}
        >
          <Text
            style={[
              styles.statusText,
              {
                color: item.status === 'active' ? theme.colors.lime : theme.colors.textSecondary,
              },
            ]}
          >
            {item.status.toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={styles.rideDetails}>
        <View style={styles.detailItem}>
          <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>Seats</Text>
          <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
            {item.available_seats}
          </Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.detailItem}>
          <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>Per Seat</Text>
          <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
            ${item.fare_per_seat.toFixed(2)}
          </Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.detailItem}>
          <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>Total</Text>
          <Text style={[styles.detailValue, { color: theme.colors.lime, fontWeight: '700' }]}>
            ${(item.available_seats * item.fare_per_seat).toFixed(2)}
          </Text>
        </View>
      </View>

      {item.status === 'active' && (
        <TouchableOpacity
          onPress={() => handleCancelRide(item.id)}
          style={[styles.cancelButton, { borderColor: theme.colors.error }]}
        >
          <Text style={[styles.cancelButtonText, { color: theme.colors.error }]}>Cancel Ride</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  if (isLoading && rides.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.lime} />
        </View>
      </View>
    );
  }

  if (error && rides.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.centerContainer}>
          <Text style={[styles.errorText, { color: theme.colors.error }]}>Error: {error}</Text>
          <TouchableOpacity
            onPress={loadRides}
            style={[styles.retryButton, { backgroundColor: theme.colors.lime }]}
          >
            <Text style={[styles.retryButtonText, { color: '#1F1F1F' }]}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (rides.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.centerContainer}>
          <Text style={styles.emptyIcon}>🚗</Text>
          <Text style={[styles.emptyTitle, { color: theme.colors.textPrimary }]}>
            No Rides Posted
          </Text>
          <Text style={[styles.emptySubtitle, { color: theme.colors.textSecondary }]}>
            Go to the Post tab to create a new ride
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <FlatList
        data={rides}
        renderItem={renderRide}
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
  rideCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  rideHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  rideInfo: {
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
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  rideDetails: {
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
  cancelButton: {
    paddingVertical: 12,
    borderTopWidth: 1,
    marginTop: 12,
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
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
