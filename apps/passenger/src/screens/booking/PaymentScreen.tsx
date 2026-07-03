import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

export function PaymentScreen({ navigation, route }: any) {
  const theme = useTheme();
  const { rideId, driverName, from, to } = route?.params || {};
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [cvv, setCvv] = useState('');
  const [loading, setLoading] = useState(false);

  const pricePerSeat = 28;
  const seats = 1;
  const totalPrice = pricePerSeat * seats;
  const platformFee = 2;
  const finalPrice = totalPrice + platformFee;

  const formatCardNumber = (text: string) => {
    const cleaned = text.replace(/\s/g, '');
    const formatted = cleaned.replace(/(\d{4})/g, '$1 ').trim();
    setCardNumber(formatted);
  };

  const formatExpiryDate = (text: string) => {
    const cleaned = text.replace(/\D/g, '');
    if (cleaned.length >= 2) {
      setExpiryDate(`${cleaned.slice(0, 2)}/${cleaned.slice(2, 4)}`);
    } else {
      setExpiryDate(cleaned);
    }
  };

  const handlePayment = async () => {
    // Validate inputs
    if (!cardNumber.replace(/\s/g, '').match(/^\d{16}$/)) {
      Alert.alert('Invalid Card', 'Please enter a valid 16-digit card number');
      return;
    }
    if (!cardHolder.trim()) {
      Alert.alert('Missing Info', 'Please enter cardholder name');
      return;
    }
    if (!expiryDate.match(/^\d{2}\/\d{2}$/)) {
      Alert.alert('Invalid Date', 'Please enter expiry date as MM/YY');
      return;
    }
    if (!cvv.match(/^\d{3,4}$/)) {
      Alert.alert('Invalid CVV', 'Please enter a valid CVV');
      return;
    }

    setLoading(true);

    // Simulate Stripe payment processing
    setTimeout(() => {
      setLoading(false);
      navigation.navigate('BookingConfirmation', {
        rideId,
        driverName,
        from,
        to,
        price: finalPrice,
        cardLastFour: cardNumber.slice(-4),
      });
    }, 2000);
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
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>Payment</Text>
        </View>

        {/* Content */}
        <View style={styles.content}>
          {/* Trip Summary */}
          <View style={[styles.summaryCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Text style={[styles.summaryTitle, { color: theme.colors.textPrimary }]}>
              Trip Summary
            </Text>

            <View style={[styles.summaryRow, { borderBottomColor: theme.colors.border }]}>
              <Text style={[styles.summaryLabel, { color: theme.colors.textSecondary }]}>
                {from} → {to}
              </Text>
              <Text style={[styles.summaryValue, { color: theme.colors.textPrimary }]}>
                ${pricePerSeat}
              </Text>
            </View>

            <View style={[styles.summaryRow, { borderBottomColor: theme.colors.border }]}>
              <Text style={[styles.summaryLabel, { color: theme.colors.textSecondary }]}>
                Seats: {seats}
              </Text>
              <Text style={[styles.summaryValue, { color: theme.colors.textPrimary }]}>
                ${totalPrice}
              </Text>
            </View>

            <View style={[styles.summaryRow, { borderBottomColor: theme.colors.border }]}>
              <Text style={[styles.summaryLabel, { color: theme.colors.textSecondary }]}>
                Platform Fee
              </Text>
              <Text style={[styles.summaryValue, { color: theme.colors.textPrimary }]}>
                ${platformFee}
              </Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={[styles.summaryTotal, { color: theme.colors.textPrimary }]}>
                Total Amount
              </Text>
              <Text style={[styles.summaryTotalValue, { color: theme.colors.lime }]}>
                ${finalPrice}
              </Text>
            </View>
          </View>

          {/* Card Details Form */}
          <View style={styles.formSection}>
            <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
              Card Details
            </Text>

            {/* Cardholder Name */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
                Cardholder Name
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    borderColor: theme.colors.border,
                    color: theme.colors.textPrimary,
                    backgroundColor: theme.colors.background,
                  },
                ]}
                placeholder="John Doe"
                placeholderTextColor={theme.colors.textHint}
                value={cardHolder}
                onChangeText={setCardHolder}
                editable={!loading}
              />
            </View>

            {/* Card Number */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
                Card Number
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    borderColor: theme.colors.border,
                    color: theme.colors.textPrimary,
                    backgroundColor: theme.colors.background,
                  },
                ]}
                placeholder="1234 5678 9012 3456"
                placeholderTextColor={theme.colors.textHint}
                value={cardNumber}
                onChangeText={formatCardNumber}
                keyboardType="numeric"
                maxLength={19}
                editable={!loading}
              />
              <Text style={[styles.testCardHint, { color: theme.colors.textHint }]}>
                Test: 4242 4242 4242 4242
              </Text>
            </View>

            {/* Expiry Date & CVV */}
            <View style={styles.row}>
              <View style={[styles.formGroup, { flex: 1, marginRight: 12 }]}>
                <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
                  Expiry Date
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      borderColor: theme.colors.border,
                      color: theme.colors.textPrimary,
                      backgroundColor: theme.colors.background,
                    },
                  ]}
                  placeholder="MM/YY"
                  placeholderTextColor={theme.colors.textHint}
                  value={expiryDate}
                  onChangeText={formatExpiryDate}
                  keyboardType="numeric"
                  maxLength={5}
                  editable={!loading}
                />
              </View>

              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
                  CVV
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      borderColor: theme.colors.border,
                      color: theme.colors.textPrimary,
                      backgroundColor: theme.colors.background,
                    },
                  ]}
                  placeholder="123"
                  placeholderTextColor={theme.colors.textHint}
                  value={cvv}
                  onChangeText={setCvv}
                  keyboardType="numeric"
                  maxLength={4}
                  secureTextEntry
                  editable={!loading}
                />
              </View>
            </View>
          </View>

          {/* Security Badge */}
          <View style={[styles.securityBadge, { backgroundColor: theme.colors.lime }]}>
            <Text style={styles.securityIcon}>🔒</Text>
            <View>
              <Text style={[styles.securityTitle, { color: '#1F1F1F' }]}>
                Secure Payment
              </Text>
              <Text style={[styles.securityText, { color: '#1F1F1F' }]}>
                Powered by Stripe
              </Text>
            </View>
          </View>
        </View>

        {/* Payment Button */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.payButton, { backgroundColor: theme.colors.lime }]}
            onPress={handlePayment}
            disabled={loading}
          >
            <Text style={[styles.payButtonText, { color: '#1F1F1F' }]}>
              {loading ? '💳 Processing...' : `💳 Pay $${finalPrice}`}
            </Text>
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
  content: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  summaryCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 24,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  summaryLabel: {
    fontSize: 13,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  summaryTotal: {
    fontSize: 15,
    fontWeight: '700',
  },
  summaryTotalValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  formSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 14,
  },
  testCardHint: {
    fontSize: 11,
    marginTop: 4,
    fontWeight: '500',
  },
  row: {
    flexDirection: 'row',
  },
  securityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 12,
  },
  securityIcon: {
    fontSize: 24,
  },
  securityTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  securityText: {
    fontSize: 12,
  },
  buttonContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  payButton: {
    paddingVertical: 16,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  payButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  bottomSpacer: {
    height: 20,
  },
});
