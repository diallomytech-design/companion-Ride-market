import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

interface Passenger {
  id: string;
  name: string;
  image: string;
  rating: number;
}

interface TripDetail {
  id: string;
  driverName: string;
  driverRating: number;
  driverReviews: number;
  driverImage: string;
  from: string;
  to: string;
  departureTime: string;
  departureDate: string;
  arrivalTime: string;
  duration: string;
  carType: string;
  carColor: string;
  carLicense: string;
  driverImage2?: string;
  seatsAvailable: number;
  totalSeats: number;
  pricePerSeat: number;
  stops: number;
  route: string;
  passengers: Passenger[];
  preferences: {
    noSmoking: boolean;
    noPets: boolean;
    quietMusic: boolean;
    noFoodDrinks: boolean;
    femaleOnly: boolean;
  };
  rules: string[];
}

export function TripDetailsScreen({ navigation, route }: any) {
  const theme = useTheme();
  const routeParams = route?.params || {};

  // Mock trip details data
  const tripDetails: TripDetail = {
    id: routeParams.rideId || '1',
    driverName: routeParams.driverName || 'Sarah M.',
    driverRating: 4.9,
    driverReviews: 127,
    driverImage: 'https://api.dicebear.com/7.x/avataaars/png?seed=Sarah&backgroundColor=A4FF00&scale=80',
    from: routeParams.from || 'Philadelphia',
    to: routeParams.to || 'Baltimore',
    departureTime: routeParams.departureTime || '2:30 PM',
    departureDate: routeParams.date || '3 Thu Jul',
    arrivalTime: '3:45 PM',
    duration: '1h 15m',
    carType: 'Honda Civic',
    carColor: 'Silver',
    carLicense: 'PAB 4287',
    seatsAvailable: 2,
    totalSeats: 4,
    pricePerSeat: 28,
    stops: 0,
    route: 'I-95 North → Direct',
    passengers: [
      {
        id: '1',
        name: 'Mike J.',
        image: 'https://api.dicebear.com/7.x/avataaars/png?seed=Mike&backgroundColor=A4FF00&scale=80',
        rating: 4.8,
      },
      {
        id: '2',
        name: 'Lisa P.',
        image: 'https://api.dicebear.com/7.x/avataaars/png?seed=Lisa&backgroundColor=A4FF00&scale=80',
        rating: 5.0,
      },
    ],
    preferences: {
      noSmoking: true,
      noPets: true,
      quietMusic: true,
      noFoodDrinks: false,
      femaleOnly: false,
    },
    rules: [
      'Please be ready 5 minutes before departure',
      'Buckle up your seatbelt',
      'Keep the car clean',
      'Respect other passengers',
      'No loud conversations',
    ],
  };

  const handleBook = () => {
    // Navigate to document upload screen for first-time booking verification
    navigation.navigate('DocumentUpload', {
      rideId: tripDetails.id,
      driverName: tripDetails.driverName,
      from: tripDetails.from,
      to: tripDetails.to,
    });
  };

  const handleMessage = () => {
    Alert.alert('Message Driver', 'Chat window opening...', [
      { text: 'OK', onPress: () => Alert.alert('Success', 'Message sent!') },
    ]);
  };

  const getPreferenceIcon = (enabled: boolean) => enabled ? '✓' : '✗';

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

        {/* Driver Card */}
        <View style={[styles.driverCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <View style={styles.driverHeader}>
            <Image
              source={{ uri: tripDetails.driverImage }}
              style={styles.driverProfileImage}
            />
            <View style={{ flex: 1 }}>
              <Text style={[styles.driverName, { color: theme.colors.textPrimary }]}>
                {tripDetails.driverName}
              </Text>
              <View style={styles.ratingRow}>
                <Text style={styles.ratingStar}>⭐</Text>
                <Text style={[styles.ratingText, { color: theme.colors.textSecondary }]}>
                  {tripDetails.driverRating} ({tripDetails.driverReviews} reviews)
                </Text>
              </View>
            </View>
          </View>

          {/* Driver Actions */}
          <View style={styles.driverActions}>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: theme.colors.lime }]}
              onPress={handleMessage}
            >
              <Text style={[styles.actionButtonText, { color: '#1F1F1F' }]}>💬 Message</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: theme.colors.lime }]}
              onPress={handleBook}
            >
              <Text style={[styles.actionButtonText, { color: '#1F1F1F' }]}>📍 Book Now</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Trip Timeline */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>Trip Details</Text>

          <View style={styles.timelineSection}>
            <View style={styles.timelineItem}>
              <View style={[styles.timelineDot, { backgroundColor: theme.colors.lime }]} />
              <View>
                <Text style={[styles.timelineLabel, { color: theme.colors.textSecondary }]}>
                  Departure
                </Text>
                <Text style={[styles.timelineTime, { color: theme.colors.textPrimary }]}>
                  {tripDetails.departureTime}
                </Text>
                <Text style={[styles.timelineDate, { color: theme.colors.textSecondary }]}>
                  {tripDetails.departureDate}
                </Text>
              </View>
            </View>

            <View style={[styles.timelineLine, { backgroundColor: theme.colors.border }]}>
              <Text style={[styles.durationBadge, { color: theme.colors.textSecondary }]}>
                {tripDetails.duration}
              </Text>
            </View>

            <View style={styles.timelineItem}>
              <View style={[styles.timelineDot, { backgroundColor: theme.colors.lime }]} />
              <View>
                <Text style={[styles.timelineLabel, { color: theme.colors.textSecondary }]}>
                  Arrival
                </Text>
                <Text style={[styles.timelineTime, { color: theme.colors.textPrimary }]}>
                  {tripDetails.arrivalTime}
                </Text>
                <Text style={[styles.timelineDate, { color: theme.colors.textSecondary }]}>
                  {tripDetails.departureDate}
                </Text>
              </View>
            </View>
          </View>

          {/* Route Info */}
          <View style={[styles.infoRow, { borderTopColor: theme.colors.border }]}>
            <View>
              <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>Route</Text>
              <Text style={[styles.infoValue, { color: theme.colors.textPrimary }]}>
                {tripDetails.route}
              </Text>
            </View>
            <View>
              <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>Stops</Text>
              <Text style={[styles.infoValue, { color: theme.colors.textPrimary }]}>
                {tripDetails.stops === 0 ? 'Direct' : `${tripDetails.stops} stop${tripDetails.stops > 1 ? 's' : ''}`}
              </Text>
            </View>
          </View>
        </View>

        {/* Car Details */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>Vehicle</Text>

          <View style={styles.infoRow}>
            <View>
              <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>Car Type</Text>
              <Text style={[styles.infoValue, { color: theme.colors.textPrimary }]}>
                {tripDetails.carType}
              </Text>
            </View>
            <View>
              <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>Color</Text>
              <Text style={[styles.infoValue, { color: theme.colors.textPrimary }]}>
                {tripDetails.carColor}
              </Text>
            </View>
          </View>

          <View style={[styles.infoRow, { borderTopColor: theme.colors.border }]}>
            <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>License Plate</Text>
            <Text style={[styles.licensePlate, { color: theme.colors.textPrimary, borderColor: theme.colors.border }]}>
              {tripDetails.carLicense}
            </Text>
          </View>
        </View>

        {/* Seats */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>Seats</Text>

          <View style={styles.seatsInfo}>
            <View style={styles.seatCounter}>
              <Text style={[styles.seatLabel, { color: theme.colors.textSecondary }]}>Available</Text>
              <Text style={[styles.seatNumber, { color: theme.colors.lime }]}>
                {tripDetails.seatsAvailable}
              </Text>
            </View>
            <View style={styles.seatCounter}>
              <Text style={[styles.seatLabel, { color: theme.colors.textSecondary }]}>Total</Text>
              <Text style={[styles.seatNumber, { color: theme.colors.textPrimary }]}>
                {tripDetails.totalSeats}
              </Text>
            </View>
            <View style={styles.seatCounter}>
              <Text style={[styles.seatLabel, { color: theme.colors.textSecondary }]}>Booked</Text>
              <Text style={[styles.seatNumber, { color: theme.colors.textPrimary }]}>
                {tripDetails.totalSeats - tripDetails.seatsAvailable}
              </Text>
            </View>
          </View>
        </View>

        {/* Passengers */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
            Passengers on this Trip ({tripDetails.passengers.length})
          </Text>

          {tripDetails.passengers.map((passenger) => (
            <View
              key={passenger.id}
              style={[styles.passengerItem, { borderBottomColor: theme.colors.border }]}
            >
              <Image
                source={{ uri: passenger.image }}
                style={styles.passengerImage}
              />
              <View style={{ flex: 1 }}>
                <Text style={[styles.passengerName, { color: theme.colors.textPrimary }]}>
                  {passenger.name}
                </Text>
                <View style={styles.passengerRating}>
                  <Text style={styles.ratingStar}>⭐</Text>
                  <Text style={[styles.ratingValue, { color: theme.colors.textSecondary }]}>
                    {passenger.rating}
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </View>

        {/* Driver Preferences */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>Driver Preferences</Text>

          <View style={styles.preferencesGrid}>
            <View style={styles.preferenceItem}>
              <Text
                style={[
                  styles.preferenceIcon,
                  {
                    color: tripDetails.preferences.noSmoking ? theme.colors.lime : theme.colors.textHint,
                  },
                ]}
              >
                🚭
              </Text>
              <Text style={[styles.preferenceLabel, { color: theme.colors.textPrimary }]}>
                No Smoking
              </Text>
            </View>

            <View style={styles.preferenceItem}>
              <Text
                style={[
                  styles.preferenceIcon,
                  {
                    color: tripDetails.preferences.noPets ? theme.colors.lime : theme.colors.textHint,
                  },
                ]}
              >
                🚫🐾
              </Text>
              <Text style={[styles.preferenceLabel, { color: theme.colors.textPrimary }]}>
                No Pets
              </Text>
            </View>

            <View style={styles.preferenceItem}>
              <Text
                style={[
                  styles.preferenceIcon,
                  {
                    color: tripDetails.preferences.quietMusic ? theme.colors.lime : theme.colors.textHint,
                  },
                ]}
              >
                🔇
              </Text>
              <Text style={[styles.preferenceLabel, { color: theme.colors.textPrimary }]}>
                Quiet Music
              </Text>
            </View>

            <View style={styles.preferenceItem}>
              <Text
                style={[
                  styles.preferenceIcon,
                  {
                    color: tripDetails.preferences.noFoodDrinks ? theme.colors.lime : theme.colors.textHint,
                  },
                ]}
              >
                🍽️
              </Text>
              <Text style={[styles.preferenceLabel, { color: theme.colors.textPrimary }]}>
                No Food/Drinks
              </Text>
            </View>
          </View>
        </View>

        {/* Driver Rules */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>Driver Rules</Text>

          {tripDetails.rules.map((rule, index) => (
            <View
              key={index}
              style={[styles.ruleItem, { borderBottomColor: theme.colors.border }]}
            >
              <Text style={[styles.ruleNumber, { color: theme.colors.lime }]}>{index + 1}.</Text>
              <Text style={[styles.ruleText, { color: theme.colors.textPrimary }]}>{rule}</Text>
            </View>
          ))}
        </View>

        {/* Price Summary */}
        <View style={[styles.priceSummary, { backgroundColor: theme.colors.lime }]}>
          <View>
            <Text style={[styles.priceLabel, { color: '#1F1F1F' }]}>Price per seat</Text>
            <Text style={[styles.priceValue, { color: '#1F1F1F' }]}>
              ${tripDetails.pricePerSeat}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.bookButtonLarge, { backgroundColor: '#1F1F1F' }]}
            onPress={handleBook}
          >
            <Text style={[styles.bookButtonLargeText, { color: theme.colors.lime }]}>Book Ride</Text>
          </TouchableOpacity>
        </View>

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
  driverCard: {
    marginHorizontal: 16,
    marginVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  driverHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  driverProfileImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: '#A4FF00',
  },
  driverName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingStar: {
    fontSize: 16,
  },
  ratingText: {
    fontSize: 13,
    fontWeight: '600',
  },
  driverActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  section: {
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  timelineSection: {
    marginBottom: 12,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  timelineDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginTop: 2,
  },
  timelineLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2,
  },
  timelineTime: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  timelineDate: {
    fontSize: 12,
  },
  timelineLine: {
    height: 32,
    width: 2,
    marginLeft: 6,
    marginVertical: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  durationBadge: {
    fontSize: 11,
    fontWeight: '600',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  licensePlate: {
    fontSize: 14,
    fontWeight: '700',
    borderWidth: 2,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  seatsInfo: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  seatCounter: {
    alignItems: 'center',
  },
  seatLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  seatNumber: {
    fontSize: 24,
    fontWeight: '700',
  },
  passengerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  passengerImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#A4FF00',
  },
  passengerName: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  passengerRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingValue: {
    fontSize: 12,
    fontWeight: '600',
  },
  preferencesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
  },
  preferenceItem: {
    width: '48%',
    alignItems: 'center',
    paddingVertical: 12,
  },
  preferenceIcon: {
    fontSize: 28,
    marginBottom: 4,
  },
  preferenceLabel: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  ruleItem: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 8,
  },
  ruleNumber: {
    fontSize: 14,
    fontWeight: '700',
  },
  ruleText: {
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
  priceSummary: {
    marginHorizontal: 16,
    marginVertical: 12,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  priceValue: {
    fontSize: 28,
    fontWeight: '700',
  },
  bookButtonLarge: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bookButtonLargeText: {
    fontSize: 14,
    fontWeight: '700',
  },
  bottomSpacer: {
    height: 20,
  },
});
