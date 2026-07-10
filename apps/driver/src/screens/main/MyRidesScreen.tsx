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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme/ThemeProvider';
import { useSessionStore } from '../../store/session.store';
import { getDriverRides, cancelRide, DRIVER_CANCELLATION_REASONS } from '@companion/shared';
import { CancellationReasonModal } from '../../components/CancellationReasonModal';
import { translateErrorMessage } from '../../i18n';

interface RideItem {
  id: string;
  from_location: string;
  to_location: string;
  departure_time: string;
  seats_available: number;
  price_per_seat: number;
  status: string;
}

export function MyRidesScreen({ navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('myRides');
  const insets = useSafeAreaInsets();
  const driverId = useSessionStore((s) => s.driverId);
  const [rides, setRides] = useState<RideItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [reasonModalRideId, setReasonModalRideId] = useState<string | null>(null);
  const [isCancellingRide, setIsCancellingRide] = useState(false);

  const loadRides = useCallback(async () => {
    try {
      setError('');
      if (!driverId) return;

      setIsLoading(true);
      const response = await getDriverRides(driverId);
      if (response.error) throw response.error;
      setRides(response.data || []);
    } catch (err: any) {
      setError(err?.message ? translateErrorMessage(err.message) : t('errors.loadRides'));
    } finally {
      setIsLoading(false);
    }
  }, [driverId, t]);

  useFocusEffect(
    useCallback(() => {
      loadRides();
    }, [loadRides])
  );

  const onRefresh = async () => {
    setIsRefreshing(true);
    await loadRides();
    setIsRefreshing(false);
  };

  const handleCancelRide = (rideId: string) => {
    setReasonModalRideId(rideId);
  };

  const handleConfirmCancelRide = async (reason: string) => {
    const rideId = reasonModalRideId;
    if (!rideId) return;
    setIsCancellingRide(true);
    try {
      const response = await cancelRide(rideId, reason);
      if (response.error) throw response.error;
      setReasonModalRideId(null);
      await loadRides();
    } catch (err: any) {
      Alert.alert(t('error', { ns: 'common' }), err?.message ? translateErrorMessage(err.message) : t('errors.cancelRide'));
    } finally {
      setIsCancellingRide(false);
    }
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
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => navigation.navigate('RideDetail', { ride: item })}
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
            {item.from_location} → {item.to_location}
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
            {t(`status.${item.status}`, { defaultValue: item.status.toUpperCase() })}
          </Text>
        </View>
      </View>

      <View style={styles.rideDetails}>
        <View style={styles.detailItem}>
          <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>{t('seats')}</Text>
          <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
            {item.seats_available}
          </Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.detailItem}>
          <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>{t('perSeat')}</Text>
          <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
            ${item.price_per_seat.toFixed(2)}
          </Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.detailItem}>
          <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>{t('total')}</Text>
          <Text style={[styles.detailValue, { color: theme.colors.lime, fontWeight: '700' }]}>
            ${(item.seats_available * item.price_per_seat).toFixed(2)}
          </Text>
        </View>
      </View>

      {item.status === 'active' && (
        <TouchableOpacity
          onPress={() => handleCancelRide(item.id)}
          style={[styles.cancelButton, { borderColor: theme.colors.error }]}
        >
          <Text style={[styles.cancelButtonText, { color: theme.colors.error }]}>{t('cancelRideButton')}</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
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
          <Text style={[styles.errorText, { color: theme.colors.error }]}>{t('errorPrefix', { message: error })}</Text>
          <TouchableOpacity
            onPress={loadRides}
            style={[styles.retryButton, { backgroundColor: theme.colors.lime }]}
          >
            <Text style={[styles.retryButtonText, { color: '#1F1F1F' }]}>{t('retry')}</Text>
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
            {t('emptyTitle')}
          </Text>
          <Text style={[styles.emptySubtitle, { color: theme.colors.textSecondary }]}>
            {t('emptySubtitle')}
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
        contentContainerStyle={[styles.listContent, { paddingTop: insets.top + 20 }]}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}
      />

      <CancellationReasonModal
        visible={!!reasonModalRideId}
        reasons={DRIVER_CANCELLATION_REASONS}
        previewMessage={t('cancelPreview')}
        isSubmitting={isCancellingRide}
        onClose={() => setReasonModalRideId(null)}
        onConfirm={handleConfirmCancelRide}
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
