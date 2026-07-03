import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Animated,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

interface Passenger {
  id: string;
  name: string;
  image: string;
  rating: number;
  joinedAt: string;
}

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
  status: 'upcoming' | 'completed';
  price: number;
  carType: string;
  carColor: string;
  carLicense: string;
  totalSeats: number;
  currentPassengers: Passenger[];
  meetPoint?: string;
  route: string;
  stops: number;
  bookedDate: string;
}

const AVAILABLE_PASSENGERS = [
  { id: 'p1', name: 'Mike J.', image: 'https://api.dicebear.com/7.x/avataaars/png?seed=Mike&backgroundColor=A4FF00&scale=80', rating: 4.8 },
  { id: 'p2', name: 'Lisa P.', image: 'https://api.dicebear.com/7.x/avataaars/png?seed=Lisa&backgroundColor=A4FF00&scale=80', rating: 5.0 },
  { id: 'p3', name: 'David K.', image: 'https://api.dicebear.com/7.x/avataaars/png?seed=David&backgroundColor=A4FF00&scale=80', rating: 4.7 },
  { id: 'p4', name: 'Emma W.', image: 'https://api.dicebear.com/7.x/avataaars/png?seed=Emma&backgroundColor=A4FF00&scale=80', rating: 4.9 },
];

export function TripDetailPassengerScreen({ navigation, route }: any) {
  const theme = useTheme();
  const tripData = route?.params?.trip || {};

  const [trip, setTrip] = useState<Trip>({
    id: tripData.id || '1',
    driverName: tripData.driverName || 'Sarah M.',
    driverImage: 'https://api.dicebear.com/7.x/avataaars/png?seed=Sarah&backgroundColor=A4FF00&scale=80',
    driverRating: 4.9,
    from: tripData.from || 'Philadelphia',
    to: tripData.to || 'Baltimore',
    date: tripData.date || '3 Thu Jul',
    departureTime: tripData.departureTime || '2:30 PM',
    arrivalTime: '3:45 PM',
    status: tripData.status || 'upcoming',
    price: tripData.price || 28,
    carType: 'Honda Civic',
    carColor: 'Silver',
    carLicense: 'PAB 4287',
    totalSeats: 4,
    currentPassengers: [
      {
        id: 'self',
        name: 'You',
        image: 'https://api.dicebear.com/7.x/avataaars/png?seed=You&backgroundColor=A4FF00&scale=80',
        rating: 0,
        joinedAt: 'now',
      },
    ],
    meetPoint: 'Starbucks - Market St',
    route: 'I-95 North → Direct',
    stops: 0,
    bookedDate: '1 Jul 2026',
  });

  const [newPassengerIndex, setNewPassengerIndex] = useState(0);
  const scaleAnim = React.useRef(new Animated.Value(0.8)).current;

  // Simulate real-time passenger updates for upcoming trips
  useEffect(() => {
    if (trip.status !== 'upcoming' || trip.currentPassengers.length >= trip.totalSeats) {
      return;
    }

    const interval = setInterval(() => {
      setTrip((prevTrip) => {
        if (prevTrip.currentPassengers.length < prevTrip.totalSeats && newPassengerIndex < AVAILABLE_PASSENGERS.length) {
          const newPassenger: Passenger = {
            ...AVAILABLE_PASSENGERS[newPassengerIndex],
            joinedAt: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
          };

          // Animate new passenger
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }).start();

          setNewPassengerIndex((prev) => prev + 1);

          return {
            ...prevTrip,
            currentPassengers: [...prevTrip.currentPassengers, newPassenger],
          };
        }
        return prevTrip;
      });
    }, 4000); // Add new passenger every 4 seconds

    return () => clearInterval(interval);
  }, [newPassengerIndex, trip.status, trip.totalSeats, trip.currentPassengers.length, scaleAnim]);

  const seatsAvailable = trip.totalSeats - trip.currentPassengers.length;
  const isFull = seatsAvailable === 0;

  const handleContactPassenger = (passenger: Passenger) => {
    if (passenger.id === 'self') return;
    Alert.alert(
      'Contact Passenger',
      `Message ${passenger.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Message', onPress: () => Alert.alert('Chat opened', `You can now message ${passenger.name}`) },
      ]
    );
  };

  const handleLeaveTrip = () => {
    Alert.alert(
      'Leave Trip',
      'Are you sure you want to leave this trip?',
      [
        { text: 'Keep Seat', style: 'cancel' },
        {
          text: 'Leave Trip',
          style: 'destructive',
          onPress: () => {
            Alert.alert('Trip Cancelled', 'You have left this trip.');
            navigation.goBack();
          },
        },
      ]
    );
  };

  return (
    <ScreenContainer edges={['top']}>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
      >
        {/* Header */}
        <View style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={[styles.backButton, { color: theme.colors.textPrimary }]}>← Back</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>Trip Details</Text>
        </View>

        {/* Trip Summary */}
        <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <View style={styles.driverSection}>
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
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: trip.status === 'upcoming' ? theme.colors.lime : theme.colors.lime },
              ]}
            >
              <Text style={[styles.statusText, { color: '#1F1F1F' }]}>
                {trip.status === 'upcoming' ? '📍 Live' : '✓ Completed'}
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

          {/* Route */}
          <View style={styles.routeSection}>
            <View style={styles.routePoint}>
              <View style={[styles.routeDot, { backgroundColor: theme.colors.lime }]} />
              <View>
                <Text style={[styles.routeLabel, { color: theme.colors.textSecondary }]}>From</Text>
                <Text style={[styles.routeCity, { color: theme.colors.textPrimary }]}>{trip.from}</Text>
              </View>
            </View>
            <View style={[styles.routeLine, { backgroundColor: theme.colors.border }]} />
            <View style={styles.routePoint}>
              <View style={[styles.routeDot, { backgroundColor: '#FF6B6B' }]} />
              <View>
                <Text style={[styles.routeLabel, { color: theme.colors.textSecondary }]}>To</Text>
                <Text style={[styles.routeCity, { color: theme.colors.textPrimary }]}>{trip.to}</Text>
              </View>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

          {/* Trip Info */}
          <View style={styles.infoGrid}>
            <View style={styles.infoItem}>
              <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>📅 Date</Text>
              <Text style={[styles.infoValue, { color: theme.colors.textPrimary }]}>{trip.date}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>🕐 Time</Text>
              <Text style={[styles.infoValue, { color: theme.colors.textPrimary }]}>{trip.departureTime}</Text>
            </View>
          </View>

          <View style={styles.infoGrid}>
            <View style={styles.infoItem}>
              <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>🚗 Car</Text>
              <Text style={[styles.infoValue, { color: theme.colors.textPrimary }]}>{trip.carType}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>📍 Plate</Text>
              <Text style={[styles.infoValue, { color: theme.colors.textPrimary }]}>{trip.carLicense}</Text>
            </View>
          </View>

          {trip.meetPoint && (
            <View style={styles.infoGrid}>
              <View style={styles.infoItem}>
                <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>📍 Meet At</Text>
                <Text style={[styles.infoValue, { color: theme.colors.textPrimary }]}>{trip.meetPoint}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Seats Info */}
        <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]}>
            🎫 Seat Status
          </Text>

          <View style={styles.seatsInfo}>
            <View style={styles.seatCounter}>
              <Text style={[styles.seatLabel, { color: theme.colors.textSecondary }]}>
                Booked
              </Text>
              <Text style={[styles.seatNumber, { color: theme.colors.textPrimary }]}>
                {trip.currentPassengers.length}
              </Text>
            </View>
            <View style={styles.dividerVertical} />
            <View style={styles.seatCounter}>
              <Text style={[styles.seatLabel, { color: theme.colors.textSecondary }]}>
                Available
              </Text>
              <Text
                style={[
                  styles.seatNumber,
                  { color: isFull ? '#FF6B6B' : theme.colors.lime },
                ]}
              >
                {seatsAvailable}
              </Text>
            </View>
            <View style={styles.dividerVertical} />
            <View style={styles.seatCounter}>
              <Text style={[styles.seatLabel, { color: theme.colors.textSecondary }]}>
                Total
              </Text>
              <Text style={[styles.seatNumber, { color: theme.colors.textPrimary }]}>
                {trip.totalSeats}
              </Text>
            </View>
          </View>

          {isFull && (
            <View
              style={[
                styles.fullBadge,
                { backgroundColor: '#FF6B6B' },
              ]}
            >
              <Text style={[styles.fullBadgeText, { color: '#FFF' }]}>
                ⚠️ Trip is Full
              </Text>
            </View>
          )}

          {trip.status === 'upcoming' && !isFull && (
            <Text style={[styles.liveUpdateText, { color: theme.colors.lime }]}>
              🔴 Live - New passengers joining...
            </Text>
          )}
        </View>

        {/* Passengers List */}
        <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]}>
            👥 Passengers on this Trip ({trip.currentPassengers.length})
          </Text>

          <View style={styles.passengersGrid}>
            {trip.currentPassengers.map((passenger, index) => (
              <Animated.View
                key={passenger.id}
                style={[
                  styles.passengerCard,
                  index === trip.currentPassengers.length - 1 && passenger.id !== 'self'
                    ? { transform: [{ scale: scaleAnim }] }
                    : {},
                ]}
              >
                <TouchableOpacity
                  onPress={() => handleContactPassenger(passenger)}
                  style={styles.passengerImageContainer}
                >
                  <Image
                    source={{ uri: passenger.image }}
                    style={styles.passengerImage}
                  />
                  {passenger.id === 'self' && (
                    <View
                      style={[
                        styles.selfBadge,
                        { backgroundColor: theme.colors.lime },
                      ]}
                    >
                      <Text style={styles.selfBadgeText}>YOU</Text>
                    </View>
                  )}
                </TouchableOpacity>

                <Text
                  style={[
                    styles.passengerName,
                    { color: theme.colors.textPrimary },
                  ]}
                  numberOfLines={1}
                >
                  {passenger.name}
                </Text>

                {passenger.rating > 0 && (
                  <View style={styles.passengerRating}>
                    <Text style={styles.ratingStar}>⭐</Text>
                    <Text
                      style={[
                        styles.ratingValue,
                        { color: theme.colors.textSecondary },
                      ]}
                    >
                      {passenger.rating}
                    </Text>
                  </View>
                )}

                {passenger.joinedAt && (
                  <Text
                    style={[
                      styles.joinedTime,
                      { color: theme.colors.textHint },
                    ]}
                  >
                    {passenger.joinedAt}
                  </Text>
                )}
              </Animated.View>
            ))}

            {/* Empty Seats */}
            {Array.from({ length: seatsAvailable }).map((_, index) => (
              <View
                key={`empty-${index}`}
                style={[
                  styles.passengerCard,
                  {
                    backgroundColor: theme.colors.background,
                    borderStyle: 'dashed',
                  },
                ]}
              >
                <View style={[styles.emptySlot, { borderColor: theme.colors.border }]}>
                  <Text style={[styles.emptySlotText, { color: theme.colors.textHint }]}>
                    ?
                  </Text>
                </View>
                <Text
                  style={[
                    styles.passengerName,
                    { color: theme.colors.textHint },
                  ]}
                >
                  Empty Seat
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Price */}
        <View style={[styles.card, { backgroundColor: theme.colors.lime }]}>
          <View style={styles.priceRow}>
            <Text style={[styles.priceLabel, { color: '#1F1F1F' }]}>Total Paid</Text>
            <Text style={[styles.priceValue, { color: '#1F1F1F' }]}>
              ${trip.price}
            </Text>
          </View>
        </View>

        {/* Action Button */}
        {trip.status === 'upcoming' && (
          <View style={styles.actionContainer}>
            <TouchableOpacity
              style={[styles.leaveButton, { borderColor: '#FF6B6B', borderWidth: 2 }]}
              onPress={handleLeaveTrip}
            >
              <Text style={[styles.leaveButtonText, { color: '#FF6B6B' }]}>
                ✕ Leave Trip
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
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
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
  },
  card: {
    marginHorizontal: 16,
    marginVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
  },
  driverSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  driverImage: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: '#A4FF00',
  },
  driverName: {
    fontSize: 16,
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
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginLeft: 'auto',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  dividerVertical: {
    width: 1,
    height: 40,
  },
  routeSection: {
    gap: 8,
    marginVertical: 12,
  },
  routePoint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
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
    height: 20,
    width: 2,
    marginLeft: 5,
  },
  infoGrid: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  infoItem: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  seatsInfo: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 12,
  },
  seatCounter: {
    alignItems: 'center',
    flex: 1,
  },
  seatLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  seatNumber: {
    fontSize: 24,
    fontWeight: '700',
  },
  fullBadge: {
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  fullBadgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  liveUpdateText: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 12,
  },
  passengersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  passengerCard: {
    width: '31%',
    alignItems: 'center',
    paddingVertical: 12,
  },
  passengerImageContainer: {
    marginBottom: 8,
    position: 'relative',
  },
  passengerImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: '#A4FF00',
  },
  selfBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  selfBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  passengerName: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 4,
  },
  passengerRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    justifyContent: 'center',
  },
  ratingValue: {
    fontSize: 11,
    fontWeight: '600',
  },
  joinedTime: {
    fontSize: 10,
    marginTop: 4,
  },
  emptySlot: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  emptySlotText: {
    fontSize: 24,
    fontWeight: '700',
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  priceValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  actionContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  leaveButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  leaveButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  bottomSpacer: {
    height: 20,
  },
});
