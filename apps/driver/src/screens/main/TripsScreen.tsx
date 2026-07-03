import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  SectionList,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../theme/ThemeProvider';
import { useSessionStore } from '../../store/session.store';
import { getDriverTrips } from '@companion/shared';

interface TripItem {
  id: string;
  ride_id: string;
  passenger_id: string;
  status: string;
  ride: {
    origin: string;
    destination: string;
    departure_time: string;
    fare_per_seat: number;
  };
}

interface SectionData {
  title: string;
  data: TripItem[];
}

export function TripsScreen() {
  const theme = useTheme();
  const driverId = useSessionStore((s) => s.driverId);
  const [trips, setTrips] = useState<TripItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      loadTrips();
    }, [driverId])
  );

  const loadTrips = async () => {
    try {
      setError('');
      if (!driverId) return;

      setIsLoading(true);
      const response = await getDriverTrips(driverId);
      if (response.error) throw response.error;
      setTrips(response.data || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load trips');
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await loadTrips();
    setIsRefreshing(false);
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return theme.colors.lime;
      case 'in_progress':
        return theme.colors.lime;
      case 'cancelled':
        return theme.colors.error;
      default:
        return theme.colors.textSecondary;
    }
  };

  const getSectionData = (): SectionData[] => {
    const activeTrips = trips.filter((t) => t.status === 'in_progress');
    const pastTrips = trips.filter((t) => t.status !== 'in_progress');

    const sections: SectionData[] = [];
    if (activeTrips.length > 0) {
      sections.push({ title: 'Active Trips', data: activeTrips });
    }
    if (pastTrips.length > 0) {
      sections.push({ title: 'Past Trips', data: pastTrips });
    }
    return sections;
  };

  const renderTripItem = ({ item }: { item: TripItem }) => (
    <View
      style={[
        styles.tripCard,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <View style={styles.tripHeader}>
        <View style={styles.tripInfo}>
          <Text style={[styles.routeText, { color: theme.colors.textPrimary }]}>
            {item.ride.origin} → {item.ride.destination}
          </Text>
          <Text style={[styles.timeText, { color: theme.colors.textSecondary }]}>
            {formatDate(item.ride.departure_time)}
          </Text>
        </View>
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: getStatusColor(item.status) + '20',
            },
          ]}
        >
          <Text
            style={[
              styles.statusText,
              {
                color: getStatusColor(item.status),
              },
            ]}
          >
            {item.status.replace('_', ' ').toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={styles.tripFare}>
        <Text style={[styles.fareLabel, { color: theme.colors.textSecondary }]}>Fare</Text>
        <Text style={[styles.fareValue, { color: theme.colors.lime, fontWeight: '700' }]}>
          ${item.ride.fare_per_seat.toFixed(2)}
        </Text>
      </View>
    </View>
  );

  const renderSectionHeader = ({ section }: { section: SectionData }) => (
    <Text style={[styles.sectionHeader, { color: theme.colors.textPrimary }]}>
      {section.title}
    </Text>
  );

  if (isLoading && trips.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.lime} />
        </View>
      </View>
    );
  }

  if (error && trips.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.centerContainer}>
          <Text style={[styles.errorText, { color: theme.colors.error }]}>Error: {error}</Text>
          <TouchableOpacity
            onPress={loadTrips}
            style={[styles.retryButton, { backgroundColor: theme.colors.lime }]}
          >
            <Text style={[styles.retryButtonText, { color: '#1F1F1F' }]}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (trips.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.centerContainer}>
          <Text style={styles.emptyIcon}>📋</Text>
          <Text style={[styles.emptyTitle, { color: theme.colors.textPrimary }]}>
            No Trips Yet
          </Text>
          <Text style={[styles.emptySubtitle, { color: theme.colors.textSecondary }]}>
            Your trips will appear here once passengers book your rides
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <SectionList
        sections={getSectionData()}
        keyExtractor={(item) => item.id}
        renderItem={renderTripItem}
        renderSectionHeader={renderSectionHeader}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}
        stickySectionHeadersEnabled={false}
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
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 20,
    marginBottom: 12,
  },
  tripCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  tripInfo: {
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
  tripFare: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(204, 255, 0, 0.1)',
  },
  fareLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  fareValue: {
    fontSize: 18,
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
