import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

export function BookingConfirmationScreen({ navigation, route }: any) {
  const theme = useTheme();
  const { rideId, driverName, from, to, price, cardLastFour } = route?.params || {};
  const scaleAnim = React.useRef(new Animated.Value(0.8)).current;
  const opacityAnim = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Animate checkmark on mount
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, [scaleAnim, opacityAnim]);

  const bookingNumber = `${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  const bookingDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const handleViewTrip = () => {
    navigation.navigate('TripsTab', { screen: 'Trips' });
  };

  const handleBackHome = () => {
    navigation.navigate('HomeTab', { screen: 'Home' });
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
      >
        {/* Success Checkmark */}
        <View style={styles.checkmarkContainer}>
          <Animated.View
            style={[
              styles.checkmark,
              {
                backgroundColor: theme.colors.lime,
                transform: [{ scale: scaleAnim }],
                opacity: opacityAnim,
              },
            ]}
          >
            <Text style={styles.checkmarkText}>✓</Text>
          </Animated.View>
        </View>

        {/* Confirmation Title */}
        <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
          Booking Confirmed!
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          Your ride is confirmed. Driver will contact you soon.
        </Text>

        {/* Booking Details */}
        <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <View style={styles.bookingHeader}>
            <View>
              <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
                Booking Number
              </Text>
              <Text style={[styles.value, { color: theme.colors.textPrimary }]}>
                {bookingNumber}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
                Booking Date
              </Text>
              <Text style={[styles.value, { color: theme.colors.textPrimary }]}>
                {bookingDate}
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

          {/* Trip Details */}
          <View style={styles.detailsSection}>
            <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
              Trip Details
            </Text>

            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                Route
              </Text>
              <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
                {from} → {to}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                Driver
              </Text>
              <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
                {driverName}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                Seats Booked
              </Text>
              <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
                1 Passenger
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

          {/* Payment Details */}
          <View style={styles.paymentSection}>
            <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
              Payment Summary
            </Text>

            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                Total Paid
              </Text>
              <Text style={[styles.detailValue, { color: theme.colors.lime }]}>
                ${price}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                Card Used
              </Text>
              <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
                ••••{cardLastFour}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                Status
              </Text>
              <View style={[styles.statusBadge, { backgroundColor: theme.colors.lime }]}>
                <Text style={[styles.statusText, { color: '#1F1F1F' }]}>
                  ✓ Completed
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* What's Next */}
        <View style={[styles.infoCard, { backgroundColor: theme.colors.lime }]}>
          <Text style={[styles.infoTitle, { color: '#1F1F1F' }]}>
            What Happens Next?
          </Text>
          <View style={styles.infoList}>
            <View style={styles.infoItem}>
              <Text style={[styles.infoNumber, { color: '#1F1F1F' }]}>1</Text>
              <Text style={[styles.infoText, { color: '#1F1F1F' }]}>
                Driver will contact you with pickup details
              </Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={[styles.infoNumber, { color: '#1F1F1F' }]}>2</Text>
              <Text style={[styles.infoText, { color: '#1F1F1F' }]}>
                Arrive 5 minutes before departure time
              </Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={[styles.infoNumber, { color: '#1F1F1F' }]}>3</Text>
              <Text style={[styles.infoText, { color: '#1F1F1F' }]}>
                Enjoy your ride! Rate driver after trip
              </Text>
            </View>
          </View>
        </View>

        {/* Confirmation Email */}
        <View style={[styles.emailCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={[styles.emailIcon]}>📧</Text>
          <Text style={[styles.emailText, { color: theme.colors.textSecondary }]}>
            Confirmation email sent to your registered email address
          </Text>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.buttonGroup}>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.colors.lime }]}
          onPress={handleViewTrip}
        >
          <Text style={[styles.buttonText, { color: '#1F1F1F' }]}>
            📍 View Trip Details
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, { borderColor: theme.colors.lime, borderWidth: 2 }]}
          onPress={handleBackHome}
        >
          <Text style={[styles.buttonText, { color: theme.colors.lime }]}>
            ← Back Home
          </Text>
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  checkmarkContainer: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  checkmark: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmarkText: {
    fontSize: 56,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 32,
  },
  card: {
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 16,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  value: {
    fontSize: 14,
    fontWeight: '700',
  },
  divider: {
    height: 1,
  },
  detailsSection: {
    padding: 16,
  },
  paymentSection: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  detailLabel: {
    fontSize: 13,
  },
  detailValue: {
    fontSize: 13,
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
  infoCard: {
    marginHorizontal: 16,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
  },
  infoList: {
    gap: 12,
  },
  infoItem: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  infoNumber: {
    fontSize: 16,
    fontWeight: '700',
    width: 24,
  },
  infoText: {
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
  emailCard: {
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  emailIcon: {
    fontSize: 24,
  },
  emailText: {
    fontSize: 13,
    flex: 1,
  },
  bottomSpacer: {
    height: 120,
  },
  buttonGroup: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  button: {
    paddingVertical: 14,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
