import React, { useState, useMemo } from 'react';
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
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

interface Ride {
  id: string;
  driverName: string;
  driverRating: number;
  driverReviews: number;
  driverImage: string;
  from: string;
  to: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  seatsAvailable: number;
  pricePerSeat: number;
  carType: string;
  carLicense: string;
  carImage?: string;
  stops: number;
  verified: boolean;
  comfort: 'economy' | 'comfort' | 'premium';
  amenities: ('wifi' | 'charger' | 'ac' | 'music' | 'quiet')[];
}

const MOCK_RIDES: Ride[] = [
  {
    id: '1',
    driverName: 'Sarah M.',
    driverRating: 4.9,
    driverReviews: 127,
    driverImage: 'https://api.dicebear.com/7.x/avataaars/png?seed=Sarah&backgroundColor=A4FF00&scale=80',
    from: 'Philadelphia',
    to: 'Baltimore',
    departureTime: '2:30 PM',
    arrivalTime: '3:45 PM',
    duration: '1h 15m',
    seatsAvailable: 2,
    pricePerSeat: 28,
    carType: 'Honda Civic',
    carLicense: 'PAB 4287',
    stops: 0,
    verified: true,
    comfort: 'comfort',
    amenities: ['wifi', 'charger', 'ac'],
  },
  {
    id: '2',
    driverName: 'John D.',
    driverRating: 4.8,
    driverReviews: 89,
    driverImage: 'https://api.dicebear.com/7.x/avataaars/png?seed=John&backgroundColor=A4FF00&scale=80',
    from: 'Philadelphia',
    to: 'Baltimore',
    departureTime: '3:00 PM',
    arrivalTime: '4:20 PM',
    duration: '1h 20m',
    seatsAvailable: 3,
    pricePerSeat: 25,
    carType: 'Toyota Camry',
    carLicense: 'PAB 7392',
    stops: 1,
    verified: true,
    comfort: 'economy',
    amenities: ['ac', 'music'],
  },
  {
    id: '3',
    driverName: 'Maria L.',
    driverRating: 5.0,
    driverReviews: 203,
    driverImage: 'https://api.dicebear.com/7.x/avataaars/png?seed=Maria&backgroundColor=A4FF00&scale=80',
    from: 'Philadelphia',
    to: 'Baltimore',
    departureTime: '3:30 PM',
    arrivalTime: '4:50 PM',
    duration: '1h 20m',
    seatsAvailable: 1,
    pricePerSeat: 32,
    carType: 'Tesla Model 3',
    carLicense: 'PAB 9876',
    stops: 0,
    verified: true,
    comfort: 'premium',
    amenities: ['wifi', 'charger', 'ac', 'music'],
  },
  {
    id: '4',
    driverName: 'Alex T.',
    driverRating: 4.7,
    driverReviews: 64,
    driverImage: 'https://api.dicebear.com/7.x/avataaars/png?seed=Alex&backgroundColor=A4FF00&scale=80',
    from: 'Philadelphia',
    to: 'Baltimore',
    departureTime: '4:00 PM',
    arrivalTime: '5:30 PM',
    duration: '1h 30m',
    seatsAvailable: 4,
    pricePerSeat: 22,
    carType: 'Hyundai Elantra',
    carLicense: 'PAB 5421',
    stops: 2,
    verified: false,
    comfort: 'economy',
    amenities: ['ac', 'quiet'],
  },
];

const AMENITY_ICONS: Record<string, string> = {
  wifi: '📶',
  charger: '🔌',
  ac: '❄️',
  music: '🎵',
  quiet: '🤐',
};

export function SearchResultsScreenEnhanced({ navigation, route }: any) {
  const theme = useTheme();
  const routeParams = route?.params || {};
  const from = routeParams?.from || 'Philadelphia';
  const to = routeParams?.to || 'Baltimore';
  const date = routeParams?.date || '3 Thu Jul';

  const [selectedSort, setSelectedSort] = useState('price');
  const [showFilters, setShowFilters] = useState(false);

  // Filter states
  const [priceRange, setPriceRange] = useState({ min: 0, max: 100 });
  const [selectedComfort, setSelectedComfort] = useState<'all' | 'economy' | 'comfort' | 'premium'>('all');
  const [minRating, setMinRating] = useState(0);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);

  // Filter rides based on criteria
  const filteredRides = useMemo(() => {
    let filtered = MOCK_RIDES.filter((ride) => {
      // Price filter
      if (ride.pricePerSeat < priceRange.min || ride.pricePerSeat > priceRange.max) {
        return false;
      }

      // Comfort filter
      if (selectedComfort !== 'all' && ride.comfort !== selectedComfort) {
        return false;
      }

      // Rating filter
      if (ride.driverRating < minRating) {
        return false;
      }

      // Amenities filter
      if (selectedAmenities.length > 0) {
        const hasAllAmenities = selectedAmenities.every((amenity) =>
          ride.amenities.includes(amenity as any)
        );
        if (!hasAllAmenities) {
          return false;
        }
      }

      return true;
    });

    // Sort filtered results
    if (selectedSort === 'price') {
      filtered.sort((a, b) => a.pricePerSeat - b.pricePerSeat);
    } else if (selectedSort === 'time') {
      filtered.sort((a, b) => {
        const timeA = parseInt(a.departureTime.split(':')[0]);
        const timeB = parseInt(b.departureTime.split(':')[0]);
        return timeA - timeB;
      });
    } else if (selectedSort === 'rating') {
      filtered.sort((a, b) => b.driverRating - a.driverRating);
    }

    return filtered;
  }, [selectedSort, priceRange, selectedComfort, minRating, selectedAmenities]);

  const toggleAmenity = (amenity: string) => {
    if (selectedAmenities.includes(amenity)) {
      setSelectedAmenities(selectedAmenities.filter((a) => a !== amenity));
    } else {
      setSelectedAmenities([...selectedAmenities, amenity]);
    }
  };

  const handleBookRide = (ride: Ride) => {
    navigation.navigate('FareEstimation', {
      from: ride.from,
      to: ride.to,
      distance: 8.5,
      duration: 18,
      selectedRideType: ride.comfort,
    });
  };

  const renderHeader = () => (
    <>
      {/* Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border },
        ]}
      >
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={[styles.backButton, { color: theme.colors.textPrimary }]}>← Back</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
            {from} → {to}
          </Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
            {date} • {filteredRides.length} rides
          </Text>
        </View>
      </View>

      {/* Sort & Filter Buttons */}
      <View
        style={[
          styles.controlBar,
          { backgroundColor: theme.colors.background, borderBottomColor: theme.colors.border },
        ]}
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
                {sortType === 'price' ? '💰 Cheapest' : sortType === 'time' ? '🕐 Earliest' : '⭐ Best Rated'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[
            styles.filterButton,
            { backgroundColor: theme.colors.lime },
          ]}
          onPress={() => setShowFilters(true)}
        >
          <Text style={[styles.filterButtonText, { color: '#1F1F1F' }]}>
            🔽 Filters {selectedAmenities.length > 0 && `(${selectedAmenities.length})`}
          </Text>
        </TouchableOpacity>
      </View>
    </>
  );

  const renderRideCard = (ride: Ride) => (
    <TouchableOpacity
      key={ride.id}
      style={[
        styles.rideCard,
        { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
      ]}
      onPress={() => navigation.navigate('TripDetails', { rideId: ride.id })}
    >
      {/* Driver & Basic Info */}
      <TouchableOpacity
        style={styles.driverSection}
        onPress={() => navigation.getParent()?.getParent()?.navigate('DriverProfile', { driverId: ride.id })}
        activeOpacity={0.7}
      >
        <Image source={{ uri: ride.driverImage }} style={styles.driverImage} />
        <View style={{ flex: 1 }}>
          <View style={styles.driverNameRow}>
            <Text style={[styles.driverName, { color: theme.colors.textPrimary }]}>
              {ride.driverName}
            </Text>
            {ride.verified && <Text style={styles.verifiedBadge}>✓</Text>}
          </View>
          <View style={styles.ratingRow}>
            <Text style={styles.ratingStars}>⭐ {ride.driverRating}</Text>
            <Text style={[styles.reviewsCount, { color: theme.colors.textSecondary }]}>
              ({ride.driverReviews} reviews)
            </Text>
          </View>
        </View>
        <View style={styles.priceSection}>
          <Text style={[styles.price, { color: theme.colors.lime }]}>${ride.pricePerSeat}</Text>
          <Text style={[styles.priceLabel, { color: theme.colors.textSecondary }]}>per seat</Text>
        </View>
      </TouchableOpacity>

      {/* Timeline */}
      <View style={styles.timelineSection}>
        <View style={styles.timelinePoint}>
          <Text style={styles.timelineIcon}>📍</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.timelineTime, { color: theme.colors.textPrimary }]}>
              {ride.departureTime}
            </Text>
            <Text style={[styles.timelineCity, { color: theme.colors.textSecondary }]}>
              {ride.from}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.timelineConnector,
            { backgroundColor: theme.colors.border },
          ]}
        >
          <Text style={[styles.durationText, { color: theme.colors.textSecondary }]}>
            {ride.duration}
          </Text>
        </View>

        <View style={styles.timelinePoint}>
          <Text style={styles.timelineIcon}>🎯</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.timelineTime, { color: theme.colors.textPrimary }]}>
              {ride.arrivalTime}
            </Text>
            <Text style={[styles.timelineCity, { color: theme.colors.textSecondary }]}>
              {ride.to}
            </Text>
          </View>
        </View>
      </View>

      {/* Amenities */}
      <View style={styles.amenitiesSection}>
        {ride.amenities.map((amenity) => (
          <View
            key={amenity}
            style={[
              styles.amenityBadge,
              { backgroundColor: theme.colors.lime + '20', borderColor: theme.colors.lime },
            ]}
          >
            <Text style={styles.amenityIcon}>{AMENITY_ICONS[amenity]}</Text>
            <Text style={[styles.amenityText, { color: theme.colors.lime }]}>
              {amenity.charAt(0).toUpperCase() + amenity.slice(1)}
            </Text>
          </View>
        ))}
        {ride.comfort !== 'economy' && (
          <View
            style={[
              styles.amenityBadge,
              {
                backgroundColor: theme.colors.warning + '20',
                borderColor: theme.colors.warning,
              },
            ]}
          >
            <Text style={[styles.amenityText, { color: theme.colors.warning }]}>
              {ride.comfort === 'premium' ? '👑 Premium' : '⭐ Comfort'}
            </Text>
          </View>
        )}
      </View>

      {/* Details Row */}
      <View style={styles.detailsRow}>
        <Text style={[styles.detailText, { color: theme.colors.textSecondary }]}>
          {ride.carType} • {ride.stops > 0 ? `${ride.stops} stop${ride.stops > 1 ? 's' : ''}` : 'Direct'}
        </Text>
        <Text style={[styles.seatsText, { color: theme.colors.lime }]}>
          {ride.seatsAvailable} seat{ride.seatsAvailable > 1 ? 's' : ''} left
        </Text>
      </View>

      {/* Book Button */}
      <TouchableOpacity
        style={[styles.bookButton, { backgroundColor: theme.colors.lime }]}
        onPress={() => handleBookRide(ride)}
      >
        <Text style={[styles.bookButtonText, { color: '#1F1F1F' }]}>
          Book Now
        </Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );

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
              No rides match your filters
            </Text>
            <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
              Try adjusting your preferences
            </Text>
          </View>
        }
      />

      {/* Filter Modal */}
      <Modal
        visible={showFilters}
        transparent
        animationType="slide"
        onRequestClose={() => setShowFilters(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
          <View style={[styles.filterModal, { backgroundColor: theme.colors.background }]}>
            {/* Header */}
            <View
              style={[
                styles.modalHeader,
                {
                  backgroundColor: theme.colors.surface,
                  borderBottomColor: theme.colors.border,
                },
              ]}
            >
              <Text style={[styles.modalTitle, { color: theme.colors.textPrimary }]}>
                Filters
              </Text>
              <TouchableOpacity onPress={() => setShowFilters(false)}>
                <Text style={[styles.closeButton, { color: theme.colors.textPrimary }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.filterContent}>
              {/* Price Range */}
              <View style={styles.filterSection}>
                <Text style={[styles.filterTitle, { color: theme.colors.textPrimary }]}>
                  💰 Price Range
                </Text>
                <View style={styles.priceRangeDisplay}>
                  <Text style={[styles.priceDisplay, { color: theme.colors.textPrimary }]}>
                    ${priceRange.min} - ${priceRange.max}
                  </Text>
                </View>
                <View style={styles.priceButtons}>
                  <TouchableOpacity
                    style={[
                      styles.priceButton,
                      priceRange.max === 50 && { backgroundColor: theme.colors.lime },
                      priceRange.max !== 50 && {
                        backgroundColor: theme.colors.surface,
                        borderWidth: 1,
                        borderColor: theme.colors.border,
                      },
                    ]}
                    onPress={() => setPriceRange({ min: 0, max: 50 })}
                  >
                    <Text
                      style={[
                        styles.priceButtonText,
                        priceRange.max === 50
                          ? { color: '#1F1F1F', fontWeight: '700' }
                          : { color: theme.colors.textSecondary },
                      ]}
                    >
                      Under $50
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.priceButton,
                      priceRange.max === 75 && { backgroundColor: theme.colors.lime },
                      priceRange.max !== 75 && {
                        backgroundColor: theme.colors.surface,
                        borderWidth: 1,
                        borderColor: theme.colors.border,
                      },
                    ]}
                    onPress={() => setPriceRange({ min: 0, max: 75 })}
                  >
                    <Text
                      style={[
                        styles.priceButtonText,
                        priceRange.max === 75
                          ? { color: '#1F1F1F', fontWeight: '700' }
                          : { color: theme.colors.textSecondary },
                      ]}
                    >
                      Under $75
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.priceButton,
                      priceRange.max === 100 && { backgroundColor: theme.colors.lime },
                      priceRange.max !== 100 && {
                        backgroundColor: theme.colors.surface,
                        borderWidth: 1,
                        borderColor: theme.colors.border,
                      },
                    ]}
                    onPress={() => setPriceRange({ min: 0, max: 100 })}
                  >
                    <Text
                      style={[
                        styles.priceButtonText,
                        priceRange.max === 100
                          ? { color: '#1F1F1F', fontWeight: '700' }
                          : { color: theme.colors.textSecondary },
                      ]}
                    >
                      All Prices
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Comfort Level */}
              <View style={styles.filterSection}>
                <Text style={[styles.filterTitle, { color: theme.colors.textPrimary }]}>
                  🚗 Comfort Level
                </Text>
                <View style={styles.comfortOptions}>
                  {(['all', 'economy', 'comfort', 'premium'] as const).map((level) => (
                    <TouchableOpacity
                      key={level}
                      style={[
                        styles.optionButton,
                        selectedComfort === level && { backgroundColor: theme.colors.lime },
                        selectedComfort !== level && {
                          backgroundColor: theme.colors.surface,
                          borderWidth: 1,
                          borderColor: theme.colors.border,
                        },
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
                        {level === 'all'
                          ? 'All'
                          : level.charAt(0).toUpperCase() + level.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Amenities */}
              <View style={styles.filterSection}>
                <Text style={[styles.filterTitle, { color: theme.colors.textPrimary }]}>
                  ✨ Amenities
                </Text>
                <View style={styles.amenitiesGrid}>
                  {Object.entries(AMENITY_ICONS).map(([amenity, icon]) => (
                    <TouchableOpacity
                      key={amenity}
                      style={[
                        styles.amenityOption,
                        selectedAmenities.includes(amenity)
                          ? { backgroundColor: theme.colors.lime }
                          : {
                              backgroundColor: theme.colors.surface,
                              borderWidth: 1,
                              borderColor: theme.colors.border,
                            },
                      ]}
                      onPress={() => toggleAmenity(amenity)}
                    >
                      <Text style={styles.amenityOptionIcon}>{icon}</Text>
                      <Text
                        style={[
                          styles.amenityOptionText,
                          selectedAmenities.includes(amenity)
                            ? { color: '#1F1F1F', fontWeight: '700' }
                            : { color: theme.colors.textSecondary },
                        ]}
                      >
                        {amenity.charAt(0).toUpperCase() + amenity.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Minimum Rating */}
              <View style={styles.filterSection}>
                <Text style={[styles.filterTitle, { color: theme.colors.textPrimary }]}>
                  ⭐ Minimum Rating
                </Text>
                <View style={styles.ratingOptions}>
                  {[0, 3, 4, 4.5].map((rating) => (
                    <TouchableOpacity
                      key={rating}
                      style={[
                        styles.ratingOption,
                        minRating === rating && { backgroundColor: theme.colors.lime },
                        minRating !== rating && {
                          backgroundColor: theme.colors.surface,
                          borderWidth: 1,
                          borderColor: theme.colors.border,
                        },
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
                        {rating === 0 ? 'All' : `${rating}+`}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </ScrollView>

            {/* Apply Button */}
            <View
              style={[
                styles.modalFooter,
                { borderTopColor: theme.colors.border },
              ]}
            >
              <TouchableOpacity
                style={[styles.applyButton, { backgroundColor: theme.colors.lime }]}
                onPress={() => setShowFilters(false)}
              >
                <Text style={[styles.applyButtonText, { color: '#1F1F1F' }]}>
                  ✓ Apply Filters
                </Text>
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
  reviewsCount: {
    fontSize: 11,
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
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 13,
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
