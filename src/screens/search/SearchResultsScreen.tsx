import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  FlatList,
  Alert,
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
  },
];

export function SearchResultsScreen({ navigation, route }: any) {
  const theme = useTheme();
  const routeParams = route?.params || {};
  const from = routeParams?.from || 'Philadelphia';
  const to = routeParams?.to || 'Baltimore';
  const date = routeParams?.date || '3 Thu Jul';

  const [selectedSort, setSelectedSort] = useState('price');
  const [rides, setRides] = useState(MOCK_RIDES);

  const handleSort = (sortBy: string) => {
    setSelectedSort(sortBy);
    let sorted = [...MOCK_RIDES];

    if (sortBy === 'price') {
      sorted.sort((a, b) => a.pricePerSeat - b.pricePerSeat);
    } else if (sortBy === 'time') {
      sorted.sort((a, b) => {
        const timeA = parseInt(a.departureTime.split(':')[0]);
        const timeB = parseInt(b.departureTime.split(':')[0]);
        return timeA - timeB;
      });
    } else if (sortBy === 'rating') {
      sorted.sort((a, b) => b.driverRating - a.driverRating);
    }

    setRides(sorted);
  };

  const handleBookRide = (ride: Ride) => {
    Alert.alert(
      'Book Ride',
      `${ride.driverName} - ${ride.carType}\n\nDeparture: ${ride.departureTime}\nPrice: $${ride.pricePerSeat}/seat`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Book Now',
          onPress: () => {
            Alert.alert(
              '✓ Booking Confirmed!',
              `Your seat is reserved with ${ride.driverName}.\n\nConfirmation sent to your email.`,
              [
                {
                  text: 'View Trip Details',
                  onPress: () => {
                    navigation.navigate('TripsTab', { screen: 'Trips' });
                  },
                },
              ]
            );
          },
        },
      ]
    );
  };

  const renderHeader = () => (
    <>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={[styles.backButton, { color: theme.colors.textPrimary }]}>← Back</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
            {from} → {to}
          </Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
            {date} • {rides.length} rides
          </Text>
        </View>
      </View>

      {/* Sort Filter Buttons */}
      <View style={[styles.filterContainer, { backgroundColor: theme.colors.background }]}>
        <TouchableOpacity
          style={[
            styles.filterButton,
            selectedSort === 'price' && [styles.filterButtonActive, { backgroundColor: theme.colors.lime }],
            selectedSort !== 'price' && { borderColor: theme.colors.border },
          ]}
          onPress={() => handleSort('price')}
        >
          <Text
            style={[
              styles.filterButtonText,
              selectedSort === 'price'
                ? { color: '#1F1F1F', fontWeight: '700' }
                : { color: theme.colors.textSecondary },
            ]}
          >
            Cheapest
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterButton,
            selectedSort === 'time' && [styles.filterButtonActive, { backgroundColor: theme.colors.lime }],
            selectedSort !== 'time' && { borderColor: theme.colors.border },
          ]}
          onPress={() => handleSort('time')}
        >
          <Text
            style={[
              styles.filterButtonText,
              selectedSort === 'time'
                ? { color: '#1F1F1F', fontWeight: '700' }
                : { color: theme.colors.textSecondary },
            ]}
          >
            Earliest
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterButton,
            selectedSort === 'rating' && [styles.filterButtonActive, { backgroundColor: theme.colors.lime }],
            selectedSort !== 'rating' && { borderColor: theme.colors.border },
          ]}
          onPress={() => handleSort('rating')}
        >
          <Text
            style={[
              styles.filterButtonText,
              selectedSort === 'rating'
                ? { color: '#1F1F1F', fontWeight: '700' }
                : { color: theme.colors.textSecondary },
            ]}
          >
            Highest Rated
          </Text>
        </TouchableOpacity>
      </View>
    </>
  );

  const handleRidePress = (ride: Ride) => {
    navigation.navigate('TripDetails', {
      rideId: ride.id,
      driverName: ride.driverName,
      from: from,
      to: to,
      date: date,
      departureTime: ride.departureTime,
    });
  };

  const renderRideCard = ({ item: ride }: { item: Ride }) => (
    <TouchableOpacity
      style={[styles.rideCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
      activeOpacity={0.7}
      onPress={() => handleRidePress(ride)}
    >
      {/* Driver Info Row */}
      <View style={styles.driverSection}>
        <Image
          source={{ uri: ride.driverImage }}
          style={styles.driverAvatar}
        />
        <View style={{ flex: 1 }}>
          <Text style={[styles.driverName, { color: theme.colors.textPrimary }]}>
            {ride.driverName}
          </Text>
          <View style={styles.ratingRow}>
            <Text style={styles.ratingStar}>⭐</Text>
            <Text style={[styles.ratingText, { color: theme.colors.textSecondary }]}>
              {ride.driverRating} ({ride.driverReviews})
            </Text>
            {ride.verified && (
              <Text style={[styles.verifiedBadge, { color: theme.colors.lime }]}>✓ Verified</Text>
            )}
          </View>
        </View>
        <View style={styles.priceTag}>
          <Text style={[styles.priceValue, { color: theme.colors.textPrimary }]}>
            ${ride.pricePerSeat}
          </Text>
          <Text style={[styles.priceLabel, { color: theme.colors.textSecondary }]}>
            /seat
          </Text>
        </View>
      </View>

      {/* Car Info */}
      <View style={[styles.carInfo, { borderTopColor: theme.colors.border }]}>
        <Text style={[styles.carType, { color: theme.colors.textPrimary }]}>
          {ride.carType}
        </Text>
        <Text style={[styles.carLicense, { color: theme.colors.textSecondary }]}>
          {ride.carLicense}
        </Text>
      </View>

      {/* Trip Timeline */}
      <View style={styles.timelineSection}>
        <View style={styles.timelineItem}>
          <View style={[styles.timelineDot, { backgroundColor: theme.colors.lime }]} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.timelineLabel, { color: theme.colors.textSecondary }]}>
              Depart
            </Text>
            <Text style={[styles.timelineTime, { color: theme.colors.textPrimary }]}>
              {ride.departureTime}
            </Text>
          </View>
        </View>

        <View style={[styles.timelineLine, { backgroundColor: theme.colors.border }]} />

        <View style={styles.timelineItem}>
          <View style={[styles.timelineDot, { backgroundColor: theme.colors.lime }]} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.timelineLabel, { color: theme.colors.textSecondary }]}>
              Arrive
            </Text>
            <Text style={[styles.timelineTime, { color: theme.colors.textPrimary }]}>
              {ride.arrivalTime}
            </Text>
          </View>
          <Text style={[styles.duration, { color: theme.colors.textSecondary }]}>
            {ride.duration}
          </Text>
        </View>
      </View>

      {/* Trip Details */}
      <View style={styles.detailsRow}>
        <View style={styles.detailItem}>
          <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
            Seats
          </Text>
          <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
            {ride.seatsAvailable}
          </Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
            Stops
          </Text>
          <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
            {ride.stops}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.bookButton, { backgroundColor: theme.colors.lime }]}
          onPress={() => handleBookRide(ride)}
        >
          <Text style={[styles.bookButtonText, { color: '#1F1F1F' }]}>
            Book
          </Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <ScreenContainer edges={['top']}>
      <FlatList
        data={rides}
        keyExtractor={(item) => item.id}
        renderItem={renderRideCard}
        scrollEnabled={true}
        showsVerticalScrollIndicator={true}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.listContainer}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  backButton: {
    fontSize: 14,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 12,
  },
  filterContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
    flexDirection: 'row',
  },
  filterButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  filterButtonActive: {
    borderWidth: 0,
  },
  filterButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    paddingBottom: 80,
  },
  rideCard: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  driverSection: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  driverAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: '#A4FF00',
  },
  driverName: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingStar: {
    fontSize: 14,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '600',
  },
  verifiedBadge: {
    fontSize: 11,
    fontWeight: '600',
    marginLeft: 4,
  },
  priceTag: {
    alignItems: 'flex-end',
  },
  priceValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  priceLabel: {
    fontSize: 11,
  },
  carInfo: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderTopWidth: 1,
  },
  carType: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  carLicense: {
    fontSize: 12,
  },
  timelineSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  timelineLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2,
  },
  timelineTime: {
    fontSize: 13,
    fontWeight: '700',
  },
  timelineLine: {
    width: 2,
    height: 16,
    marginLeft: 5,
    marginVertical: 4,
  },
  duration: {
    fontSize: 12,
    fontWeight: '600',
  },
  detailsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    alignItems: 'center',
  },
  detailItem: {
    alignItems: 'center',
    flex: 1,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  bookButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bookButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
