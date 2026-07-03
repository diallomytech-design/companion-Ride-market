import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

interface FareBreakdown {
  baseFare: number;
  distanceCharge: number;
  timeCharge: number;
  surgePricing: number;
  discount: number;
  tax: number;
  total: number;
}

interface RideOption {
  type: 'economy' | 'comfort' | 'premium';
  label: string;
  icon: string;
  eta: number;
  fare: number;
  discount: number;
}

export function FareEstimationScreen({ navigation, route }: any) {
  const theme = useTheme();
  const { from, to, distance = 8.5, duration = 18, selectedRideType = 'economy' } = route.params || {};

  const [selectedType, setSelectedType] = useState<'economy' | 'comfort' | 'premium'>(selectedRideType);
  const [showBreakdown, setShowBreakdown] = useState(false);

  // Calculate fare based on ride type and distance
  const rideOptions: RideOption[] = useMemo(() => {
    const baseRates = {
      economy: { baseFare: 2.5, perMile: 1.25, perMin: 0.22 },
      comfort: { baseFare: 3.5, perMile: 1.65, perMin: 0.28 },
      premium: { baseFare: 5.0, perMile: 2.25, perMin: 0.35 },
    };

    const rates = baseRates[selectedType];
    const distanceCharge = distance * rates.perMile;
    const timeCharge = duration * rates.perMin;
    const subtotal = rates.baseFare + distanceCharge + timeCharge;

    // Apply surge pricing (20% during peak hours - simulated)
    const surge = subtotal * 0.15;
    const surgeTotal = subtotal + surge;

    // Apply discount (if first ride or promo)
    const discount = surgeTotal * 0.1;
    const afterDiscount = surgeTotal - discount;

    // Calculate tax (8% sales tax)
    const tax = afterDiscount * 0.08;
    const total = afterDiscount + tax;

    return [
      {
        type: 'economy',
        label: 'Economy',
        icon: '🚗',
        eta: 8,
        fare: Math.round((2.5 + distance * 1.25 + duration * 0.22 + (2.5 + distance * 1.25 + duration * 0.22) * 0.15 - (2.5 + distance * 1.25 + duration * 0.22 + (2.5 + distance * 1.25 + duration * 0.22) * 0.15) * 0.1 + ((2.5 + distance * 1.25 + duration * 0.22 + (2.5 + distance * 1.25 + duration * 0.22) * 0.15 - (2.5 + distance * 1.25 + duration * 0.22 + (2.5 + distance * 1.25 + duration * 0.22) * 0.15) * 0.1) * 0.08)) * 100) / 100,
        discount: 0,
      },
      {
        type: 'comfort',
        label: 'Comfort',
        icon: '🚙',
        eta: 9,
        fare: Math.round((3.5 + distance * 1.65 + duration * 0.28 + (3.5 + distance * 1.65 + duration * 0.28) * 0.15 - (3.5 + distance * 1.65 + duration * 0.28 + (3.5 + distance * 1.65 + duration * 0.28) * 0.15) * 0.1 + ((3.5 + distance * 1.65 + duration * 0.28 + (3.5 + distance * 1.65 + duration * 0.28) * 0.15 - (3.5 + distance * 1.65 + duration * 0.28 + (3.5 + distance * 1.65 + duration * 0.28) * 0.15) * 0.1) * 0.08)) * 100) / 100,
        discount: 0,
      },
      {
        type: 'premium',
        label: 'Premium',
        icon: '🚗‍',
        eta: 7,
        fare: Math.round((5.0 + distance * 2.25 + duration * 0.35 + (5.0 + distance * 2.25 + duration * 0.35) * 0.15 - (5.0 + distance * 2.25 + duration * 0.35 + (5.0 + distance * 2.25 + duration * 0.35) * 0.15) * 0.1 + ((5.0 + distance * 2.25 + duration * 0.35 + (5.0 + distance * 2.25 + duration * 0.35) * 0.15 - (5.0 + distance * 2.25 + duration * 0.35 + (5.0 + distance * 2.25 + duration * 0.35) * 0.15) * 0.1) * 0.08)) * 100) / 100,
        discount: 0,
      },
    ];
  }, [distance, duration, selectedType]);

  const selectedOption = rideOptions.find((r) => r.type === selectedType);

  // Calculate detailed breakdown
  const breakdown: FareBreakdown = useMemo(() => {
    const rates = {
      economy: { baseFare: 2.5, perMile: 1.25, perMin: 0.22 },
      comfort: { baseFare: 3.5, perMile: 1.65, perMin: 0.28 },
      premium: { baseFare: 5.0, perMile: 2.25, perMin: 0.35 },
    }[selectedType];

    const baseFare = rates.baseFare;
    const distanceCharge = Number((distance * rates.perMile).toFixed(2));
    const timeCharge = Number((duration * rates.perMin).toFixed(2));
    const subtotal = baseFare + distanceCharge + timeCharge;
    const surgePricing = Number((subtotal * 0.15).toFixed(2));
    const subtotalWithSurge = subtotal + surgePricing;
    const discount = Number((subtotalWithSurge * 0.1).toFixed(2));
    const afterDiscount = subtotalWithSurge - discount;
    const tax = Number((afterDiscount * 0.08).toFixed(2));
    const total = Number((afterDiscount + tax).toFixed(2));

    return {
      baseFare,
      distanceCharge,
      timeCharge,
      surgePricing,
      discount,
      tax,
      total,
    };
  }, [selectedType, distance, duration]);

  const handleContinue = () => {
    navigation.navigate('BookingConfirmation', {
      from,
      to,
      distance,
      duration,
      rideType: selectedType,
      fare: breakdown.total,
    });
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
            Fare Breakdown
          </Text>
          <View style={styles.spacer} />
        </View>

        {/* Route Summary */}
        <View style={styles.routeSection}>
          <View style={styles.routeInfo}>
            <Text style={[styles.routeLabel, { color: theme.colors.textSecondary }]}>
              From
            </Text>
            <Text style={[styles.routeText, { color: theme.colors.textPrimary }]}>
              {from}
            </Text>
          </View>

          <View style={styles.routeDivider} />

          <View style={styles.routeInfo}>
            <Text style={[styles.routeLabel, { color: theme.colors.textSecondary }]}>
              To
            </Text>
            <Text style={[styles.routeText, { color: theme.colors.textPrimary }]}>
              {to}
            </Text>
          </View>
        </View>

        {/* Trip Details */}
        <View style={[styles.tripDetailsBox, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
              📏 Distance
            </Text>
            <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
              {distance} km
            </Text>
          </View>
          <View style={[styles.detailDivider, { backgroundColor: theme.colors.border }]} />
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
              ⏱️ Estimated Time
            </Text>
            <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
              {duration} min
            </Text>
          </View>
          <View style={[styles.detailDivider, { backgroundColor: theme.colors.border }]} />
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
              📅 ETA Window
            </Text>
            <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
              2:15 PM - 2:35 PM
            </Text>
          </View>
        </View>

        {/* Surge Pricing Alert */}
        {breakdown.surgePricing > 0 && (
          <View
            style={[
              styles.alertBox,
              {
                backgroundColor: theme.colors.warning + '15',
                borderColor: theme.colors.warning + '40',
              },
            ]}
          >
            <Text style={styles.alertIcon}>⚡</Text>
            <View style={styles.alertContent}>
              <Text style={[styles.alertTitle, { color: theme.colors.textPrimary }]}>
                Peak Hours Pricing Active
              </Text>
              <Text style={[styles.alertText, { color: theme.colors.textSecondary }]}>
                15% surge due to high demand. Price will return to normal soon.
              </Text>
            </View>
          </View>
        )}

        {/* Ride Type Selection */}
        <View style={styles.rideTypesSection}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
            Choose Ride Type
          </Text>

          <View style={styles.rideOptionsContainer}>
            {rideOptions.map((option) => (
              <TouchableOpacity
                key={option.type}
                style={[
                  styles.rideOption,
                  {
                    backgroundColor: selectedType === option.type ? theme.colors.lime + '20' : theme.colors.surface,
                    borderColor: selectedType === option.type ? theme.colors.lime : theme.colors.border,
                    borderWidth: 2,
                  },
                ]}
                onPress={() => setSelectedType(option.type)}
              >
                <Text style={styles.rideIcon}>{option.icon}</Text>
                <View style={styles.rideTypeInfo}>
                  <Text style={[styles.rideTypeLabel, { color: theme.colors.textPrimary }]}>
                    {option.label}
                  </Text>
                  <Text style={[styles.rideEta, { color: theme.colors.textSecondary }]}>
                    {option.eta} min
                  </Text>
                </View>
                <Text style={[styles.ridePrice, { color: selectedType === option.type ? theme.colors.lime : theme.colors.textPrimary }]}>
                  ${option.fare.toFixed(2)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Fare Breakdown Collapsible */}
        <TouchableOpacity
          style={[
            styles.breakdownToggle,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
          onPress={() => setShowBreakdown(!showBreakdown)}
        >
          <View style={styles.breakdownToggleContent}>
            <Text style={[styles.breakdownToggleText, { color: theme.colors.textPrimary }]}>
              💰 Detailed Fare Breakdown
            </Text>
            <Text style={{ color: theme.colors.textSecondary }}>
              {showBreakdown ? '▼' : '▶'}
            </Text>
          </View>
        </TouchableOpacity>

        {showBreakdown && (
          <View style={[styles.breakdownBox, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <View style={styles.breakdownItem}>
              <Text style={[styles.breakdownLabel, { color: theme.colors.textSecondary }]}>
                Base Fare
              </Text>
              <Text style={[styles.breakdownAmount, { color: theme.colors.textPrimary }]}>
                ${breakdown.baseFare.toFixed(2)}
              </Text>
            </View>

            <View style={styles.breakdownItem}>
              <Text style={[styles.breakdownLabel, { color: theme.colors.textSecondary }]}>
                Distance ({distance} km)
              </Text>
              <Text style={[styles.breakdownAmount, { color: theme.colors.textPrimary }]}>
                ${breakdown.distanceCharge.toFixed(2)}
              </Text>
            </View>

            <View style={styles.breakdownItem}>
              <Text style={[styles.breakdownLabel, { color: theme.colors.textSecondary }]}>
                Time ({duration} min)
              </Text>
              <Text style={[styles.breakdownAmount, { color: theme.colors.textPrimary }]}>
                ${breakdown.timeCharge.toFixed(2)}
              </Text>
            </View>

            {breakdown.surgePricing > 0 && (
              <View style={styles.breakdownItem}>
                <Text style={[styles.breakdownLabel, { color: theme.colors.warning }]}>
                  Peak Hours (15%)
                </Text>
                <Text style={[styles.breakdownAmount, { color: theme.colors.warning }]}>
                  +${breakdown.surgePricing.toFixed(2)}
                </Text>
              </View>
            )}

            {breakdown.discount > 0 && (
              <View style={styles.breakdownItem}>
                <Text style={[styles.breakdownLabel, { color: theme.colors.lime }]}>
                  Welcome Discount (10%)
                </Text>
                <Text style={[styles.breakdownAmount, { color: theme.colors.lime }]}>
                  -${breakdown.discount.toFixed(2)}
                </Text>
              </View>
            )}

            <View style={[styles.breakdownDivider, { backgroundColor: theme.colors.border }]} />

            <View style={styles.breakdownItem}>
              <Text style={[styles.breakdownLabel, { color: theme.colors.textSecondary }]}>
                Subtotal
              </Text>
              <Text style={[styles.breakdownAmount, { color: theme.colors.textPrimary }]}>
                ${(breakdown.baseFare + breakdown.distanceCharge + breakdown.timeCharge + breakdown.surgePricing - breakdown.discount).toFixed(2)}
              </Text>
            </View>

            <View style={styles.breakdownItem}>
              <Text style={[styles.breakdownLabel, { color: theme.colors.textSecondary }]}>
                Tax (8%)
              </Text>
              <Text style={[styles.breakdownAmount, { color: theme.colors.textPrimary }]}>
                ${breakdown.tax.toFixed(2)}
              </Text>
            </View>

            <View style={[styles.breakdownDivider, { backgroundColor: theme.colors.border }]} />

            <View style={styles.breakdownItem}>
              <Text style={[styles.breakdownTotalLabel, { color: theme.colors.textPrimary }]}>
                Total Fare
              </Text>
              <Text style={[styles.breakdownTotal, { color: theme.colors.lime }]}>
                ${breakdown.total.toFixed(2)}
              </Text>
            </View>
          </View>
        )}

        {/* Trust & Transparency Message */}
        <View
          style={[
            styles.trustBox,
            {
              backgroundColor: theme.colors.lime + '10',
              borderColor: theme.colors.lime + '30',
            },
          ]}
        >
          <Text style={styles.trustIcon}>✓</Text>
          <View>
            <Text style={[styles.trustTitle, { color: theme.colors.lime }]}>
              Fair Pricing Guaranteed
            </Text>
            <Text style={[styles.trustText, { color: theme.colors.textSecondary }]}>
              No hidden fees. Price locked until pickup. You'll receive a receipt with your confirmation.
            </Text>
          </View>
        </View>

        <View style={styles.spacer} />
      </ScrollView>

      {/* Continue Button */}
      <View style={[styles.bottomContainer, { backgroundColor: theme.colors.background }]}>
        <TouchableOpacity
          style={[styles.continueButton, { backgroundColor: theme.colors.lime }]}
          onPress={handleContinue}
        >
          <Text style={[styles.continueButtonText, { color: '#1F1F1F' }]}>
            Continue to Booking • ${breakdown.total.toFixed(2)}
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#A4FF00',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  spacer: {
    width: 40,
  },
  routeSection: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  routeInfo: {
    marginVertical: 8,
  },
  routeLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  routeText: {
    fontSize: 16,
    fontWeight: '700',
  },
  routeDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginVertical: 12,
  },
  tripDetailsBox: {
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  detailLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  detailDivider: {
    height: 1,
    marginVertical: 8,
  },
  alertBox: {
    flexDirection: 'row',
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 12,
    marginBottom: 16,
  },
  alertIcon: {
    fontSize: 20,
    marginTop: 2,
  },
  alertContent: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  alertText: {
    fontSize: 12,
    lineHeight: 16,
  },
  rideTypesSection: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  rideOptionsContainer: {
    gap: 12,
  },
  rideOption: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  rideIcon: {
    fontSize: 28,
  },
  rideTypeInfo: {
    flex: 1,
  },
  rideTypeLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  rideEta: {
    fontSize: 12,
    marginTop: 2,
  },
  ridePrice: {
    fontSize: 16,
    fontWeight: '700',
  },
  breakdownToggle: {
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
  },
  breakdownToggleContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  breakdownToggleText: {
    fontSize: 13,
    fontWeight: '700',
  },
  breakdownBox: {
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  breakdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  breakdownLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  breakdownAmount: {
    fontSize: 13,
    fontWeight: '700',
  },
  breakdownDivider: {
    height: 1,
    marginVertical: 8,
  },
  breakdownTotalLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  breakdownTotal: {
    fontSize: 18,
    fontWeight: '700',
  },
  trustBox: {
    flexDirection: 'row',
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 12,
    marginBottom: 20,
  },
  trustIcon: {
    fontSize: 20,
    marginTop: 2,
  },
  trustTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  trustText: {
    fontSize: 12,
    lineHeight: 16,
  },
  bottomContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  continueButton: {
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  continueButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
