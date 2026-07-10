import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ActivityIndicator, Alert, ScrollView, TextInput } from 'react-native';
import { useStripe } from '@stripe/stripe-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';
import { createPaymentIntent, confirmRideOffer, validatePromoCode, type PromoValidationResult } from '@companion/shared';
import { translateErrorMessage } from '@/i18n';

// Matches the RideResult shape built by SearchResultsScreenEnhanced — the
// full ride card data is passed through via navigation params so this screen
// doesn't need to re-fetch anything.
interface RideParam {
  id: string;
  driverId: string;
  driverName: string;
  driverRating: number;
  driverAvatarUrl: string | null;
  fromLocation: string;
  toLocation: string;
  departureTime: string;
  pricePerSeat: number;
}

function formatDateTime(dateString: string) {
  return new Date(dateString).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function PaymentConfirmationScreen({ navigation, route }: any) {
  const theme = useTheme();
  const { t } = useTranslation('paymentConfirmation');
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const ride: RideParam = route.params.ride;
  // Defaults to 1 for every existing call site (normal single-seat booking);
  // only a "book the entire car" private-request fulfillment (TripsScreen's
  // Requests tab) passes a higher value, pre-locked to the ride's full
  // seats_available. See PART 4 of 20240729000001_private_ride_requests.sql
  // for the server-side hold this relies on.
  const effectiveSeats: number = route.params.seats ?? 1;

  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [promoInput, setPromoInput] = useState('');
  const [isValidatingPromo, setIsValidatingPromo] = useState(false);
  const [appliedPromo, setAppliedPromo] = useState<PromoValidationResult | null>(null);

  const subtotal = ride.pricePerSeat * effectiveSeats;
  const total = appliedPromo?.discounted_price ?? subtotal;

  const handleApplyPromo = async () => {
    if (!promoInput.trim()) return;
    setIsValidatingPromo(true);
    const { data, error } = await validatePromoCode(promoInput.trim(), subtotal);
    setIsValidatingPromo(false);

    if (error) {
      const message = (error as any)?.message;
      Alert.alert(t('alerts.errorTitle'), message ? translateErrorMessage(message) : t('alerts.promoValidationError'));
      return;
    }
    if (!data?.valid) {
      Alert.alert(t('alerts.invalidCodeTitle'), data?.reason || t('alerts.invalidCodeMessage'));
      return;
    }
    setAppliedPromo(data);
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoInput('');
  };

  const handleConfirmAndPay = async () => {
    setIsProcessing(true);
    try {
      const piResponse = await createPaymentIntent(ride.id, effectiveSeats, appliedPromo ? promoInput.trim() : null);
      if (piResponse.error) throw piResponse.error;
      const { clientSecret, customerId, ephemeralKey, paymentIntentId } = piResponse.data as any;

      const initResult = await initPaymentSheet({
        merchantDisplayName: 'Companion',
        paymentIntentClientSecret: clientSecret,
        customerId,
        customerEphemeralKeySecret: ephemeralKey,
        returnURL: 'companion://stripe-redirect',
      });
      if (initResult.error) throw new Error(initResult.error.message);

      const sheetResult = await presentPaymentSheet();
      if (sheetResult.error) {
        // User backing out of the sheet isn't an error worth surfacing —
        // no hold was ever placed since the card was never confirmed.
        if (sheetResult.error.code !== 'Canceled') {
          Alert.alert(t('alerts.paymentFailedTitle'), sheetResult.error.message);
        }
        return;
      }

      const confirmResponse = await confirmRideOffer(ride.id, paymentIntentId, effectiveSeats, null);
      if (confirmResponse.error) throw confirmResponse.error;

      setIsSuccess(true);
    } catch (err: any) {
      Alert.alert(t('alerts.errorTitle'), err?.message ? translateErrorMessage(err.message) : t('alerts.paymentErrorFallback'));
    } finally {
      setIsProcessing(false);
    }
  };

  if (isSuccess) {
    return (
      <ScreenContainer edges={['top', 'bottom']}>
        <View style={styles.successContainer}>
          <Text style={[styles.successIcon, { color: theme.colors.lime }]}>✓</Text>
          <Text style={[styles.successTitle, { color: theme.colors.textPrimary }]}>{t('success.title')}</Text>
          <Text style={[styles.successSubtitle, { color: theme.colors.textSecondary }]}>
            {t('success.subtitle', { name: ride.driverName })}
          </Text>
          <TouchableOpacity
            style={[styles.doneButton, { backgroundColor: theme.colors.lime }]}
            onPress={() => navigation.popToTop()}
          >
            <Text style={[styles.doneButtonText, { color: '#1F1F1F' }]}>{t('success.done')}</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['top']}>
      <View style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} disabled={isProcessing}>
          <Text style={[styles.backButton, { color: theme.colors.textPrimary }]}>{t('back')}</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>{t('headerTitle')}</Text>
      </View>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <View style={styles.driverRow}>
            {ride.driverAvatarUrl ? (
              <Image source={{ uri: ride.driverAvatarUrl }} style={styles.driverImage} />
            ) : (
              <View style={[styles.driverImage, styles.driverImagePlaceholder, { backgroundColor: theme.colors.lime + '30' }]}>
                <Text style={{ color: theme.colors.lime, fontWeight: '700', fontSize: 18 }}>
                  {ride.driverName.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={[styles.driverName, { color: theme.colors.textPrimary }]}>{ride.driverName}</Text>
              <Text style={[styles.driverRating, { color: theme.colors.textSecondary }]}>
                ⭐ {ride.driverRating.toFixed(1)}
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

          <View style={styles.routeSection}>
            <View style={styles.routePoint}>
              <View style={[styles.routeDot, { backgroundColor: theme.colors.lime }]} />
              <Text style={[styles.routeCity, { color: theme.colors.textPrimary }]}>{ride.fromLocation}</Text>
            </View>
            <View style={[styles.routeLine, { backgroundColor: theme.colors.border }]} />
            <View style={styles.routePoint}>
              <View style={[styles.routeDot, { backgroundColor: '#FF6B6B' }]} />
              <Text style={[styles.routeCity, { color: theme.colors.textPrimary }]}>{ride.toLocation}</Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>{t('departure')}</Text>
            <Text style={[styles.infoValue, { color: theme.colors.textPrimary }]}>
              {formatDateTime(ride.departureTime)}
            </Text>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]}>{t('promoCode.title')}</Text>
          {appliedPromo ? (
            <View style={[styles.appliedPromoRow, { backgroundColor: theme.colors.lime + '20', borderColor: theme.colors.lime + '50' }]}>
              <Text style={[styles.appliedPromoText, { color: theme.colors.lime }]}>
                {t('promoCode.applied', { code: promoInput.trim().toUpperCase() })}
              </Text>
              <TouchableOpacity onPress={handleRemovePromo}>
                <Text style={[styles.removePromoText, { color: theme.colors.error }]}>✕</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.promoInputRow}>
              <TextInput
                style={[
                  styles.promoInputField,
                  { backgroundColor: theme.colors.background, color: theme.colors.textPrimary, borderColor: theme.colors.border },
                ]}
                placeholder={t('promoCode.placeholder')}
                placeholderTextColor={theme.colors.textHint}
                value={promoInput}
                onChangeText={setPromoInput}
                autoCapitalize="characters"
                editable={!isValidatingPromo}
              />
              <TouchableOpacity
                style={[styles.applyPromoButton, { backgroundColor: theme.colors.lime, opacity: isValidatingPromo ? 0.6 : 1 }]}
                onPress={handleApplyPromo}
                disabled={isValidatingPromo}
              >
                {isValidatingPromo ? (
                  <ActivityIndicator size="small" color="#1F1F1F" />
                ) : (
                  <Text style={styles.applyPromoButtonText}>{t('promoCode.apply')}</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]}>{t('priceBreakdown.title')}</Text>
          <View style={styles.priceRow}>
            <Text style={[styles.priceLabel, { color: theme.colors.textSecondary }]}>
              {effectiveSeats === 1
                ? t('priceBreakdown.oneSeat')
                : t('priceBreakdown.seatsSubtotal', { count: effectiveSeats, price: ride.pricePerSeat.toFixed(2) })}
            </Text>
            <Text style={[styles.priceValue, { color: theme.colors.textPrimary }]}>
              ${subtotal.toFixed(2)}
            </Text>
          </View>
          {appliedPromo && (
            <View style={styles.priceRow}>
              <Text style={[styles.priceLabel, { color: theme.colors.lime }]}>{t('priceBreakdown.discount')}</Text>
              <Text style={[styles.priceValue, { color: theme.colors.lime }]}>
                -${(subtotal - total).toFixed(2)}
              </Text>
            </View>
          )}
          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />
          <View style={styles.priceRow}>
            <Text style={[styles.totalLabel, { color: theme.colors.textPrimary }]}>{t('priceBreakdown.total')}</Text>
            <Text style={[styles.totalValue, { color: theme.colors.lime }]}>${total.toFixed(2)}</Text>
          </View>
        </View>

        <Text style={[styles.disclaimer, { color: theme.colors.textSecondary }]}>
          {t('disclaimer', { name: ride.driverName })}
        </Text>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: theme.colors.background, borderTopColor: theme.colors.border }]}>
        <TouchableOpacity
          style={[styles.payButton, { backgroundColor: theme.colors.lime, opacity: isProcessing ? 0.6 : 1 }]}
          onPress={handleConfirmAndPay}
          disabled={isProcessing}
        >
          {isProcessing ? (
            <ActivityIndicator color="#1F1F1F" />
          ) : (
            <Text style={[styles.payButtonText, { color: '#1F1F1F' }]}>
              {t('payButton', { amount: total.toFixed(2) })}
            </Text>
          )}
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
  },
  card: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
  },
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
  driverName: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  driverRating: {
    fontSize: 12,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    marginVertical: 14,
  },
  routeSection: {
    gap: 8,
  },
  routePoint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  routeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  routeCity: {
    fontSize: 14,
    fontWeight: '700',
  },
  routeLine: {
    height: 16,
    width: 2,
    marginLeft: 4,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  infoLabel: {
    fontSize: 13,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  promoInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  promoInputField: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '600',
  },
  applyPromoButton: {
    paddingHorizontal: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  applyPromoButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  appliedPromoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  appliedPromoText: {
    fontSize: 14,
    fontWeight: '700',
  },
  removePromoText: {
    fontSize: 16,
    fontWeight: '700',
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: 14,
  },
  priceValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  disclaimer: {
    fontSize: 12,
    lineHeight: 17,
    marginHorizontal: 16,
    marginTop: 16,
  },
  bottomSpacer: {
    height: 20,
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  payButton: {
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  payButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  successIcon: {
    fontSize: 64,
    fontWeight: '700',
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  successSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 32,
  },
  doneButton: {
    paddingHorizontal: 40,
    paddingVertical: 14,
    borderRadius: 12,
  },
  doneButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
