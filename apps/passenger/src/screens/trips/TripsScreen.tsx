import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  FlatList,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

interface Trip {
  id: string;
  driverName: string;
  driverImage: string;
  driverRating: number;
  from: string;
  to: string;
  date: string;
  departureTime: string;
  arrivalTime: string;
  status: 'upcoming' | 'completed' | 'cancelled';
  price: number;
  carType: string;
  carLicense: string;
  passengers: number;
  bookedDate: string;
  meetPoint?: string;
}

const UPCOMING_TRIPS: Trip[] = [
  {
    id: '1',
    driverName: 'Sarah M.',
    driverImage: 'https://api.dicebear.com/7.x/avataaars/png?seed=Sarah&backgroundColor=A4FF00&scale=80',
    driverRating: 4.9,
    from: 'Philadelphia',
    to: 'Baltimore',
    date: '3 Thu Jul',
    departureTime: '2:30 PM',
    arrivalTime: '3:45 PM',
    status: 'upcoming',
    price: 28,
    carType: 'Honda Civic',
    carLicense: 'PAB 4287',
    passengers: 1,
    bookedDate: '1 Jul 2026',
    meetPoint: 'Starbucks - Market St',
  },
  {
    id: '2',
    driverName: 'John D.',
    driverImage: 'https://api.dicebear.com/7.x/avataaars/png?seed=John&backgroundColor=A4FF00&scale=80',
    driverRating: 4.8,
    from: 'Philadelphia',
    to: 'New York',
    date: '5 Sat Jul',
    departureTime: '10:00 AM',
    arrivalTime: '12:30 PM',
    status: 'upcoming',
    price: 35,
    carType: 'Toyota Camry',
    carLicense: 'PAB 7392',
    passengers: 1,
    bookedDate: '2 Jul 2026',
  },
];

const COMPLETED_TRIPS: Trip[] = [
  {
    id: '3',
    driverName: 'Maria L.',
    driverImage: 'https://api.dicebear.com/7.x/avataaars/png?seed=Maria&backgroundColor=A4FF00&scale=80',
    driverRating: 5.0,
    from: 'Philadelphia',
    to: 'Washington DC',
    date: '28 Jun',
    departureTime: '3:00 PM',
    arrivalTime: '5:30 PM',
    status: 'completed',
    price: 45,
    carType: 'Tesla Model 3',
    carLicense: 'PAB 9876',
    passengers: 1,
    bookedDate: '25 Jun 2026',
  },
  {
    id: '4',
    driverName: 'Alex T.',
    driverImage: 'https://api.dicebear.com/7.x/avataaars/png?seed=Alex&backgroundColor=A4FF00&scale=80',
    driverRating: 4.7,
    from: 'Philadelphia',
    to: 'Baltimore',
    date: '20 Jun',
    departureTime: '11:00 AM',
    arrivalTime: '12:30 PM',
    status: 'completed',
    price: 28,
    carType: 'Hyundai Elantra',
    carLicense: 'PAB 5421',
    passengers: 1,
    bookedDate: '18 Jun 2026',
  },
];

export function TripsScreen({ navigation }: any) {
  const theme = useTheme();
  const [selectedTab, setSelectedTab] = useState<'upcoming' | 'completed'>('upcoming');

  const handleCancel = (trip: Trip) => {
    Alert.alert(
      'Cancel Trip',
      `Cancel trip with ${trip.driverName} on ${trip.date}?`,
      [
        { text: 'Keep Trip', style: 'cancel' },
        {
          text: 'Cancel Trip',
          style: 'destructive',
          onPress: () => {
            Alert.alert('Trip Cancelled', 'Your booking has been cancelled and refunded.');
          },
        },
      ]
    );
  };

  const handleShare = (trip: Trip) => {
    Alert.alert(
      'Share Trip',
      `Share your ride to ${trip.to}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Share via:',
          onPress: () => Alert.alert('Sharing...', 'Trip details copied to clipboard'),
        },
      ]
    );
  };

  const handleContact = (trip: Trip) => {
    Alert.alert(
      'Contact Driver',
      `Message ${trip.driverName}`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Call', onPress: () => Alert.alert('Calling...', `Calling ${trip.driverName}`) },
        { text: 'Message', onPress: () => Alert.alert('Chat opened', `You can now message ${trip.driverName}`) },
      ]
    );
  };

  const handleRate = (trip: Trip) => {
    Alert.alert(
      'Rate Trip',
      `How was your trip with ${trip.driverName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: '⭐⭐⭐⭐⭐ 5 Stars', onPress: () => Alert.alert('Thanks!', 'Your rating has been submitted') },
      ]
    );
  };

  const trips = selectedTab === 'upcoming' ? UPCOMING_TRIPS : COMPLETED_TRIPS;

  const handleViewTripDetails = (trip: Trip) => {
    navigation.navigate('TripDetailPassenger', { trip });
  };

  const renderTripCard = (trip: Trip) => (
    <TouchableOpacity
      key={trip.id}
      style={[styles.tripCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
      activeOpacity={0.7}
      onPress={() => handleViewTripDetails(trip)}
    >
      {/* Trip Header */}
      <View style={styles.tripHeader}>
        <View style={styles.driverInfo}>
          <Image
            source={{ uri: trip.driverImage }}
            style={styles.driverImage}
          />
          <View style={{ flex: 1 }}>
            <Text style={[styles.driverName, { color: theme.colors.textPrimary }]}>
              {trip.driverName}
            </Text>
            <View style={styles.ratingRow}>
              <Text style={styles.ratingStar}>⭐</Text>
              <Text style={[styles.ratingText, { color: theme.colors.textSecondary }]}>
                {trip.driverRating}
              </Text>
            </View>
          </View>
        </View>

        {/* Status Badge */}
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor:
                trip.status === 'upcoming'
                  ? theme.colors.lime
                  : trip.status === 'completed'
                    ? theme.colors.lime
                    : '#FF6B6B',
            },
          ]}
        >
          <Text
            style={[
              styles.statusText,
              {
                color:
                  trip.status === 'upcoming' || trip.status === 'completed'
                    ? '#1F1F1F'
                    : '#FFF',
              },
            ]}
          >
            {trip.status === 'upcoming' ? '📍 Upcoming' : trip.status === 'completed' ? '✓ Completed' : '✕ Cancelled'}
          </Text>
        </View>
      </View>

      {/* Route Section */}
      <View
        style={[
          styles.routeSection,
          {
            backgroundColor: theme.colors.background,
            borderTopColor: theme.colors.border,
            borderBottomColor: theme.colors.border,
          },
        ]}
      >
        <View style={styles.routePoint}>
          <View style={[styles.routeDot, { backgroundColor: theme.colors.lime }]} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.routeLabel, { color: theme.colors.textSecondary }]}>
              From
            </Text>
            <Text style={[styles.routeCity, { color: theme.colors.textPrimary }]}>
              {trip.from}
            </Text>
          </View>
        </View>

        <View style={[styles.routeLine, { backgroundColor: theme.colors.border }]} />

        <View style={styles.routePoint}>
          <View style={[styles.routeDot, { backgroundColor: '#FF6B6B' }]} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.routeLabel, { color: theme.colors.textSecondary }]}>
              To
            </Text>
            <Text style={[styles.routeCity, { color: theme.colors.textPrimary }]}>
              {trip.to}
            </Text>
          </View>
        </View>
      </View>

      {/* Trip Details */}
      <View style={styles.detailsContainer}>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
            📅 Date
          </Text>
          <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
            {trip.date}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
            🕐 Time
          </Text>
          <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
            {trip.departureTime} - {trip.arrivalTime}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
            🚗 Vehicle
          </Text>
          <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
            {trip.carType} ({trip.carLicense})
          </Text>
        </View>

        {trip.meetPoint && (
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
              📍 Meet at
            </Text>
            <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
              {trip.meetPoint}
            </Text>
          </View>
        )}
      </View>

      {/* Price */}
      <View
        style={[
          styles.priceSection,
          {
            backgroundColor: theme.colors.background,
            borderTopColor: theme.colors.border,
          },
        ]}
      >
        <Text style={[styles.priceLabel, { color: theme.colors.textSecondary }]}>
          Total Paid
        </Text>
        <Text style={[styles.priceValue, { color: theme.colors.lime }]}>
          ${trip.price}
        </Text>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsContainer}>
        {trip.status === 'upcoming' ? (
          <>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: theme.colors.lime }]}
              onPress={() => handleContact(trip)}
            >
              <Text style={[styles.actionButtonText, { color: '#1F1F1F' }]}>
                💬 Message
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.actionButton,
                { borderColor: theme.colors.border, borderWidth: 1 },
              ]}
              onPress={() => handleShare(trip)}
            >
              <Text style={[styles.actionButtonText, { color: theme.colors.textPrimary }]}>
                📤 Share
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.actionButton,
                { borderColor: '#FF6B6B', borderWidth: 1 },
              ]}
              onPress={() => handleCancel(trip)}
            >
              <Text style={[styles.actionButtonText, { color: '#FF6B6B' }]}>
                ✕ Cancel
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: theme.colors.lime }]}
              onPress={() => handleRate(trip)}
            >
              <Text style={[styles.actionButtonText, { color: '#1F1F1F' }]}>
                ⭐ Rate Trip
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.actionButton,
                { borderColor: theme.colors.border, borderWidth: 1 },
              ]}
              onPress={() => navigation.navigate('RideReceipt', { tripId: trip.id })}
            >
              <Text style={[styles.actionButtonText, { color: theme.colors.textPrimary }]}>
                📋 Receipt
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.actionButton,
                { borderColor: theme.colors.border, borderWidth: 1 },
              ]}
              onPress={() => handleContact(trip)}
            >
              <Text style={[styles.actionButtonText, { color: theme.colors.textPrimary }]}>
                💬 Message
              </Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <ScreenContainer edges={['top']}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}>
        <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
          My Trips
        </Text>
        <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
          {selectedTab === 'upcoming' ? UPCOMING_TRIPS.length : COMPLETED_TRIPS.length} trips
        </Text>
      </View>

      {/* Tab Buttons */}
      <View style={[styles.tabContainer, { backgroundColor: theme.colors.background }]}>
        <TouchableOpacity
          style={[
            styles.tab,
            selectedTab === 'upcoming' && [
              styles.tabActive,
              { backgroundColor: theme.colors.lime },
            ],
          ]}
          onPress={() => setSelectedTab('upcoming')}
        >
          <Text
            style={[
              styles.tabText,
              selectedTab === 'upcoming'
                ? { color: '#1F1F1F', fontWeight: '700' }
                : { color: theme.colors.textSecondary },
            ]}
          >
            📍 Upcoming
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tab,
            selectedTab === 'completed' && [
              styles.tabActive,
              { backgroundColor: theme.colors.lime },
            ],
          ]}
          onPress={() => setSelectedTab('completed')}
        >
          <Text
            style={[
              styles.tabText,
              selectedTab === 'completed'
                ? { color: '#1F1F1F', fontWeight: '700' }
                : { color: theme.colors.textSecondary },
            ]}
          >
            ✓ Completed
          </Text>
        </TouchableOpacity>
      </View>

      {/* Trips List */}
      <FlatList
        data={trips}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => renderTripCard(item)}
        scrollEnabled={true}
        showsVerticalScrollIndicator={true}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={[styles.emptyIcon, { color: theme.colors.lime }]}>
              {selectedTab === 'upcoming' ? '📭' : '✓'}
            </Text>
            <Text style={[styles.emptyText, { color: theme.colors.textPrimary }]}>
              {selectedTab === 'upcoming'
                ? 'No upcoming trips'
                : 'No completed trips yet'}
            </Text>
            {selectedTab === 'upcoming' && (
              <TouchableOpacity
                style={[styles.bookButton, { backgroundColor: theme.colors.lime }]}
                onPress={() => navigation.navigate('SearchTab', { screen: 'Search' })}
              >
                <Text style={[styles.bookButtonText, { color: '#1F1F1F' }]}>
                  🔍 Find a Ride
                </Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 13,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  tabActive: {
    borderRadius: 8,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    paddingBottom: 80,
  },
  tripCard: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  driverImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#A4FF00',
  },
  driverName: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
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
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  routeSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  routePoint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  routeDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 4,
  },
  routeLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2,
  },
  routeCity: {
    fontSize: 14,
    fontWeight: '700',
  },
  routeLine: {
    height: 16,
    width: 2,
    marginLeft: 5,
    marginBottom: 12,
  },
  detailsContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  priceSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  priceLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  priceValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  actionsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 24,
  },
  bookButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  bookButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
