import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  FlatList,
  Alert,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';
import { searchRides, AMENITY_OPTIONS } from '@companion/shared';

interface RideResult {
  id: string;
  driverId: string;
  driverName: string;
  driverRating: number;
  driverAvatarUrl: string | null;
  driverVerified: boolean;
  fromLocation: string;
  toLocation: string;
  departureTime: string;
  arrivalTime: string;
  seatsAvailable: number;
  pricePerSeat: number;
  vehicleType: string;
  licensePlate: string;
  stops: number;
  comfortLevel: string;
  amenities: string[];
}

// Raw shape returned by searchRides: a `rides` row joined with its `driver`
// (drivers row) and the driver's own `user` (users row). Field names match
// the actual Postgres schema, not the display-friendly RideResult above.
interface RawRide {
  id: string;
  from_location: string;
  to_location: string;
  departure_time: string;
  arrival_time: string;
  seats_available: number;
  price_per_seat: number;
  comfort_level: string;
  amenities: string[];
  stops: number;
  driver: {
    id: string;
    vehicle_type: string;
    license_plate: string;
    rating: number;
    verified: boolean;
    user: {
      first_name: string | null;
      last_name: string | null;
      avatar_url: string | null;
    } | null;
  } | null;
}

function toRideResult(raw: RawRide, t: TFunction): RideResult {
  const driverName =
    [raw.driver?.user?.first_name, raw.driver?.user?.last_name].filter(Boolean).join(' ') ||
    t('defaultDriverName', { ns: 'searchResults' });

  return {
    id: raw.id,
    driverId: raw.driver?.id || '',
    driverName,
    driverRating: raw.driver?.rating ?? 0,
    driverAvatarUrl: raw.driver?.user?.avatar_url ?? null,
    driverVerified: raw.driver?.verified ?? false,
    fromLocation: raw.from_location,
    toLocation: raw.to_location,
    departureTime: raw.departure_time,
    arrivalTime: raw.arrival_time,
    seatsAvailable: raw.seats_available,
    pricePerSeat: raw.price_per_seat,
    vehicleType: raw.driver?.vehicle_type ?? t('defaultVehicleType', { ns: 'searchResults' }),
    licensePlate: raw.driver?.license_plate ?? '',
    stops: raw.stops,
    comfortLevel: raw.comfort_level,
    amenities: raw.amenities || [],
  };
}

function formatTime(dateString: string) {
  return new Date(dateString).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

function formatDuration(departure: string, arrival: string) {
  const minutes = Math.round((new Date(arrival).getTime() - new Date(departure).getTime()) / 60000);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return remaining === 0 ? `${hours}h` : `${hours}h ${remaining}m`;
}

export function SearchResultsScreenEnhanced({ navigation, route }: any) {
  const theme = useTheme();
  const { t } = useTranslation('searchResults');
  const routeParams = route?.params || {};
  const from = routeParams?.from || '';
  const to = routeParams?.to || '';
  const date = routeParams?.date || '';

  const [rides, setRides] = useState<RideResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedSort, setSelectedSort] = useState('price');
  const [showFilters, setShowFilters] = useState(false);

  const [priceRange, setPriceRange] = useState({ min: 0, max: 1000 });
  const [selectedComfort, setSelectedComfort] = useState<'all' | 'economy' | 'comfort' | 'premium'>('all');
  const [minRating, setMinRating] = useState(0);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);

  const loadRides = useCallback(async () => {
    if (!from || !to) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      const response = await searchRides(from, to);
      if (response.error) throw response.error;
      const raw = (response.data || []) as unknown as RawRide[];
      setRides(raw.map((r) => toRideResult(r, t)));
    } catch (err: any) {
      setError(err?.message || t('errorFallback'));
    } finally {
      setIsLoading(false);
    }
  }, [from, to, t]);

  useEffect(() => {
    loadRides();
  }, [loadRides]);

  const filteredRides = useMemo(() => {
    let filtered = rides.filter((ride) => {
      if (ride.pricePerSeat < priceRange.min || ride.pricePerSeat > priceRange.max) return false;
      if (selectedComfort !== 'all' && ride.comfortLevel !== selectedComfort) return false;
      if (ride.driverRating < minRating) return false;
      if (selectedAmenities.length > 0) {
        const hasAll = selectedAmenities.every((a) => ride.amenities.includes(a));
        if (!hasAll) return false;
      }
      return true;
    });

    if (selectedSort === 'price') {
      filtered = [...filtered].sort((a, b) => a.pricePerSeat - b.pricePerSeat);
    } else if (selectedSort === 'time') {
      filtered = [...filtered].sort(
        (a, b) => new Date(a.departureTime).getTime() - new Date(b.departureTime).getTime()
      );
    } else if (selectedSort === 'rating') {
      filtered = [...filtered].sort((a, b) => b.driverRating - a.driverRating);
    }

    return filtered;
  }, [rides, selectedSort, priceRange, selectedComfort, minRating, selectedAmenities]);

  const toggleAmenity = (amenity: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity]
    );
  };

  const handleRequestRide = (ride: RideResult) => {
    navigation.navigate('PaymentConfirmation', { ride });
  };

  const renderHeader = () => (
    <>
      <View
        style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}
      >
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={[styles.backButton, { color: theme.colors.textPrimary }]}>{t('back')}</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
            {from} → {to}
          </Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
            {date ? `${date} • ` : ''}
            {t('rideCount', { count: filteredRides.length })}
          </Text>
        </View>
      </View>

      <View
        style={[styles.controlBar, { backgroundColor: theme.colors.background, borderBottomColor: theme.colors.border }]}
      >
        <View style={styles.sortButtonsContainer}>
          {['price', 'time', 'rating'].map((sortType) => (
            <TouchableOpacity
              key={sortType}
              style={[
                styles.sortButton,
                selectedSort === sortType
                  ? { backgroundColor: theme.colors.lime }
                  : { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border },
              ]}
              onPress={() => setSelectedSort(sortType)}
            >
              <Text
                style={[
                  styles.sortButtonText,
                  selectedSort === sortType
                    ? { color: '#1F1F1F', fontWeight: '700' }
                    : { color: theme.colors.textSecondary },
                ]}
              >
                {sortType === 'price' ? t('sort.cheapest') : sortType === 'time' ? t('sort.earliest') : t('sort.bestRated')}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.filterButton, { backgroundColor: theme.colors.lime }]}
          onPress={() => setShowFilters(true)}
        >
          <Text style={[styles.filterButtonText, { color: '#1F1F1F' }]}>
            {t('filtersButton')} {selectedAmenities.length > 0 && `(${selectedAmenities.length})`}
          </Text>
        </TouchableOpacity>
      </View>
    </>
  );

  const renderRideCard = (ride: RideResult) => (
    <View
      key={ride.id}
      style={[styles.rideCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
    >
      <View style={styles.driverSection}>
        {ride.driverAvatarUrl ? (
          <Image source={{ uri: ride.driverAvatarUrl }} style={styles.driverImage} />
        ) : (
          <View style={[styles.driverImage, styles.driverImagePlaceholder, { backgroundColor: theme.colors.lime + '30' }]}>
            <Text style={{ color: theme.colors.lime, fontWeight: '700', fontSize: 16 }}>
              {ride.driverName.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <View style={styles.driverNameRow}>
            <Text style={[styles.driverName, { color: theme.colors.textPrimary }]}>{ride.driverName}</Text>
            {ride.driverVerified && <Text style={styles.verifiedBadge}>✓</Text>}
          </View>
          <View style={styles.ratingRow}>
            <Text style={styles.ratingStars}>⭐ {ride.driverRating.toFixed(1)}</Text>
          </View>
        </View>
        <View style={styles.priceSection}>
          <Text style={[styles.price, { color: theme.colors.lime }]}>${ride.pricePerSeat.toFixed(2)}</Text>
          <Text style={[styles.priceLabel, { color: theme.colors.textSecondary }]}>{t('perSeat')}</Text>
        </View>
      </View>

      <View style={styles.timelineSection}>
        <View style={styles.timelinePoint}>
          <Text style={styles.timelineIcon}>📍</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.timelineTime, { color: theme.colors.textPrimary }]}>
              {formatTime(ride.departureTime)}
            </Text>
            <Text style={[styles.timelineCity, { color: theme.colors.textSecondary }]}>{ride.fromLocation}</Text>
          </View>
        </View>

        <View style={[styles.timelineConnector, { backgroundColor: theme.colors.border }]}>
          <Text style={[styles.durationText, { color: theme.colors.textSecondary }]}>
            {formatDuration(ride.departureTime, ride.arrivalTime)}
          </Text>
        </View>

        <View style={styles.timelinePoint}>
          <Text style={styles.timelineIcon}>🎯</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.timelineTime, { color: theme.colors.textPrimary }]}>
              {formatTime(ride.arrivalTime)}
            </Text>
            <Text style={[styles.timelineCity, { color: theme.colors.textSecondary }]}>{ride.toLocation}</Text>
          </View>
        </View>
      </View>

      {ride.amenities.length > 0 && (
        <View style={styles.amenitiesSection}>
          {ride.amenities.map((amenity) => {
            const amenityInfo = AMENITY_OPTIONS.find((a) => a.code === amenity);
            return (
              <View
                key={amenity}
                style={[styles.amenityBadge, { backgroundColor: theme.colors.lime + '20', borderColor: theme.colors.lime }]}
              >
                <Text style={styles.amenityIcon}>{amenityInfo?.icon || '•'}</Text>
                <Text style={[styles.amenityText, { color: theme.colors.lime }]}>
                  {amenityInfo ? t(amenityInfo.i18nKey, { ns: 'shared' }) : amenity}
                </Text>
              </View>
            );
          })}
          {ride.comfortLevel !== 'economy' && (
            <View
              style={[styles.amenityBadge, { backgroundColor: theme.colors.warning + '20', borderColor: theme.colors.warning }]}
            >
              <Text style={[styles.amenityText, { color: theme.colors.warning }]}>
                {ride.comfortLevel === 'premium' ? t('comfortBadge.premium') : t('comfortBadge.comfort')}
              </Text>
            </View>
          )}
        </View>
      )}

      <View style={styles.detailsRow}>
        <Text style={[styles.detailText, { color: theme.colors.textSecondary }]}>
          {ride.vehicleType} • {ride.stops > 0 ? t('stops', { count: ride.stops }) : t('direct')}
        </Text>
        <Text style={[styles.seatsText, { color: theme.colors.lime }]}>
          {t('seatsLeft', { count: ride.seatsAvailable })}
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.bookButton, { backgroundColor: theme.colors.lime }]}
        onPress={() => handleRequestRide(ride)}
      >
        <Text style={[styles.bookButtonText, { color: '#1F1F1F' }]}>{t('requestToBook')}</Text>
      </TouchableOpacity>
    </View>
  );

  if (isLoading) {
    return (
      <ScreenContainer edges={['top']}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.lime} />
        </View>
      </ScreenContainer>
    );
  }

  if (error) {
    return (
      <ScreenContainer edges={['top']}>
        <View style={styles.centerContainer}>
          <Text style={[styles.emptyText, { color: theme.colors.error }]}>{t('errorPrefix', { message: error })}</Text>
          <TouchableOpacity
            style={[styles.bookButton, { backgroundColor: theme.colors.lime, marginTop: 16, paddingHorizontal: 24 }]}
            onPress={loadRides}
          >
            <Text style={[styles.bookButtonText, { color: '#1F1F1F' }]}>{t('retry')}</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['top']}>
      <FlatList
        data={filteredRides}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => renderRideCard(item)}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.listContent}
        scrollEventThrottle={16}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🔍</Text>
            <Text style={[styles.emptyText, { color: theme.colors.textPrimary }]}>
              {t('empty.title')}
            </Text>
            <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
              {t('empty.subtitle')}
            </Text>
            <TouchableOpacity
              style={[styles.requestRideButton, { backgroundColor: theme.colors.lime }]}
              onPress={() => navigation.navigate('RequestRide', { from, to, date })}
            >
              <Text style={[styles.requestRideButtonText, { color: '#1F1F1F' }]}>
                {t('empty.requestRideButton')}
              </Text>
            </TouchableOpacity>
          </View>
        }
      />

      <Modal visible={showFilters} transparent animationType="slide" onRequestClose={() => setShowFilters(false)}>
        <View style={[styles.modalContainer, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
          <View style={[styles.filterModal, { backgroundColor: theme.colors.background }]}>
            <View style={[styles.modalHeader, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}>
              <Text style={[styles.modalTitle, { color: theme.colors.textPrimary }]}>{t('filterModal.title')}</Text>
              <TouchableOpacity onPress={() => setShowFilters(false)}>
                <Text style={[styles.closeButton, { color: theme.colors.textPrimary }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.filterContent}>
              <View style={styles.filterSection}>
                <Text style={[styles.filterTitle, { color: theme.colors.textPrimary }]}>{t('filterModal.priceRange')}</Text>
                <View style={styles.priceRangeDisplay}>
                  <Text style={[styles.priceDisplay, { color: theme.colors.textPrimary }]}>
                    {t('filterModal.priceDisplay', { min: priceRange.min, max: priceRange.max })}
                  </Text>
                </View>
                <View style={styles.priceButtons}>
                  {[50, 75, 1000].map((max) => (
                    <TouchableOpacity
                      key={max}
                      style={[
                        styles.priceButton,
                        priceRange.max === max
                          ? { backgroundColor: theme.colors.lime }
                          : { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border },
                      ]}
                      onPress={() => setPriceRange({ min: 0, max })}
                    >
                      <Text
                        style={[
                          styles.priceButtonText,
                          priceRange.max === max
                            ? { color: '#1F1F1F', fontWeight: '700' }
                            : { color: theme.colors.textSecondary },
                        ]}
                      >
                        {max === 1000 ? t('filterModal.allPrices') : t('filterModal.underPrice', { max })}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.filterSection}>
                <Text style={[styles.filterTitle, { color: theme.colors.textPrimary }]}>{t('filterModal.comfortLevel')}</Text>
                <View style={styles.comfortOptions}>
                  {(['all', 'economy', 'comfort', 'premium'] as const).map((level) => (
                    <TouchableOpacity
                      key={level}
                      style={[
                        styles.optionButton,
                        selectedComfort === level
                          ? { backgroundColor: theme.colors.lime }
                          : { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border },
                      ]}
                      onPress={() => setSelectedComfort(level)}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          selectedComfort === level
                            ? { color: '#1F1F1F', fontWeight: '700' }
                            : { color: theme.colors.textSecondary },
                        ]}
                      >
                        {level === 'all' ? t('filterModal.all') : t(`comfortLevel.${level}`)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.filterSection}>
                <Text style={[styles.filterTitle, { color: theme.colors.textPrimary }]}>{t('filterModal.amenities')}</Text>
                <View style={styles.amenitiesGrid}>
                  {AMENITY_OPTIONS.map((amenity) => (
                    <TouchableOpacity
                      key={amenity.code}
                      style={[
                        styles.amenityOption,
                        selectedAmenities.includes(amenity.code)
                          ? { backgroundColor: theme.colors.lime }
                          : { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border },
                      ]}
                      onPress={() => toggleAmenity(amenity.code)}
                    >
                      <Text style={styles.amenityOptionIcon}>{amenity.icon}</Text>
                      <Text
                        style={[
                          styles.amenityOptionText,
                          selectedAmenities.includes(amenity.code)
                            ? { color: '#1F1F1F', fontWeight: '700' }
                            : { color: theme.colors.textSecondary },
                        ]}
                      >
                        {t(amenity.i18nKey, { ns: 'shared' })}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.filterSection}>
                <Text style={[styles.filterTitle, { color: theme.colors.textPrimary }]}>{t('filterModal.minimumRating')}</Text>
                <View style={styles.ratingOptions}>
                  {[0, 3, 4, 4.5].map((rating) => (
                    <TouchableOpacity
                      key={rating}
                      style={[
                        styles.ratingOption,
                        minRating === rating
                          ? { backgroundColor: theme.colors.lime }
                          : { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border },
                      ]}
                      onPress={() => setMinRating(rating)}
                    >
                      <Text
                        style={[
                          styles.ratingOptionText,
                          minRating === rating
                            ? { color: '#1F1F1F', fontWeight: '700' }
                            : { color: theme.colors.textSecondary },
                        ]}
                      >
                        {rating === 0 ? t('filterModal.all') : t('filterModal.ratingPlus', { rating })}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </ScrollView>

            <View style={[styles.modalFooter, { borderTopColor: theme.colors.border }]}>
              <TouchableOpacity
                style={[styles.applyButton, { backgroundColor: theme.colors.lime }]}
                onPress={() => setShowFilters(false)}
              >
                <Text style={[styles.applyButtonText, { color: '#1F1F1F' }]}>{t('filterModal.applyFilters')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingVertical: 12,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 13,
  },
  controlBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 8,
  },
  sortButtonsContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  sortButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  sortButtonText: {
    fontSize: 11,
    fontWeight: '600',
  },
  filterButton: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  filterButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  rideCard: {
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  driverSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  driverImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  driverImagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  driverName: {
    fontSize: 14,
    fontWeight: '700',
  },
  verifiedBadge: {
    fontSize: 12,
    color: '#A4FF00',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ratingStars: {
    fontSize: 12,
    fontWeight: '600',
  },
  priceSection: {
    alignItems: 'flex-end',
  },
  price: {
    fontSize: 16,
    fontWeight: '700',
  },
  priceLabel: {
    fontSize: 11,
  },
  timelineSection: {
    marginVertical: 8,
  },
  timelinePoint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  timelineIcon: {
    fontSize: 16,
  },
  timelineTime: {
    fontSize: 13,
    fontWeight: '700',
  },
  timelineCity: {
    fontSize: 11,
  },
  timelineConnector: {
    height: 20,
    marginLeft: 7,
    marginVertical: 2,
    borderLeftWidth: 2,
  },
  durationText: {
    fontSize: 10,
    marginLeft: -20,
    marginTop: 2,
  },
  amenitiesSection: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  amenityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  amenityIcon: {
    fontSize: 12,
  },
  amenityText: {
    fontSize: 10,
    fontWeight: '600',
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailText: {
    fontSize: 12,
  },
  seatsText: {
    fontSize: 12,
    fontWeight: '600',
  },
  bookButton: {
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  bookButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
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
  requestRideButton: {
    marginTop: 20,
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 8,
    alignItems: 'center',
  },
  requestRideButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  filterModal: {
    maxHeight: '90%',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  closeButton: {
    fontSize: 20,
    fontWeight: '600',
  },
  filterContent: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  filterSection: {
    marginBottom: 28,
  },
  filterTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  priceRangeDisplay: {
    alignItems: 'center',
    marginBottom: 12,
  },
  priceDisplay: {
    fontSize: 16,
    fontWeight: '700',
  },
  priceButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  priceButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  priceButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  comfortOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  optionButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  optionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  amenitiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  amenityOption: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  amenityOptionIcon: {
    fontSize: 16,
  },
  amenityOptionText: {
    fontSize: 11,
    fontWeight: '600',
  },
  ratingOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  ratingOption: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  ratingOptionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  modalFooter: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
  },
  applyButton: {
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  applyButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
