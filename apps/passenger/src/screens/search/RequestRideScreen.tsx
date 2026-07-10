import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { useSessionStore } from '@/store/session.store';
import { ScreenContainer } from '@/components/ScreenContainer';
import { MonthlyCalendar } from '@/components/MonthlyCalendar';
import { CityAutocompleteInput } from '@/components/CityAutocompleteInput';
import { createRideRequest } from '@companion/shared';

const MIN_SEATS = 1;
const MAX_SEATS = 8;

export function RequestRideScreen({ navigation, route }: any) {
  const theme = useTheme();
  const { t } = useTranslation('requestRide');
  const userId = useSessionStore((s) => s.userId);

  const [fromCity, setFromCity] = useState(route.params?.from ?? '');
  const [toCity, setToCity] = useState(route.params?.to ?? '');
  const [seats, setSeats] = useState(1);
  const [maxPrice, setMaxPrice] = useState('');
  const [rideType, setRideType] = useState<'shared' | 'private'>('shared');
  const [desiredDate, setDesiredDate] = useState<Date | null>(null);
  const [showCalendar, setShowCalendar] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const formatDateDisplay = (date: Date) => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${date.getDate()} ${days[date.getDay()]} ${months[date.getMonth()]}`;
  };

  const handleCalendarDateSelect = (date: Date) => {
    setDesiredDate(date);
    setShowCalendar(false);
  };

  const handleSubmit = async () => {
    if (!fromCity.trim()) {
      Alert.alert(t('alerts.missingInfoTitle'), t('alerts.missingDeparture'));
      return;
    }
    if (!toCity.trim()) {
      Alert.alert(t('alerts.missingInfoTitle'), t('alerts.missingDestination'));
      return;
    }
    if (fromCity.trim().toLowerCase() === toCity.trim().toLowerCase()) {
      Alert.alert(t('alerts.sameLocationTitle'), t('alerts.sameLocationMessage'));
      return;
    }
    if (!desiredDate) {
      Alert.alert(t('alerts.missingInfoTitle'), t('alerts.missingDate'));
      return;
    }
    const priceValue = parseFloat(maxPrice);
    if (!priceValue || priceValue <= 0) {
      Alert.alert(t('alerts.missingInfoTitle'), t('alerts.missingPrice'));
      return;
    }
    if (!userId) return;

    setIsSubmitting(true);
    try {
      const { error } = await createRideRequest(userId, {
        fromLocation: fromCity.trim(),
        toLocation: toCity.trim(),
        desiredDepartureTime: desiredDate.toISOString(),
        seats,
        maxPricePerSeat: priceValue,
        rideType,
      });
      if (error) throw error;
      setSubmitted(true);
    } catch (err: any) {
      Alert.alert(t('errors.genericTitle'), err?.message || t('errors.submitFailed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <ScreenContainer edges={['top', 'bottom']}>
        <View style={styles.confirmationContainer}>
          <Text style={styles.confirmationIcon}>✅</Text>
          <Text style={[styles.confirmationTitle, { color: theme.colors.textPrimary }]}>
            {t('confirmation.title')}
          </Text>
          <Text style={[styles.confirmationSubtitle, { color: theme.colors.textSecondary }]}>
            {t('confirmation.subtitle')}
          </Text>
          <TouchableOpacity
            style={[styles.doneButton, { backgroundColor: theme.colors.lime }]}
            onPress={() => navigation.navigate('Search')}
          >
            <Text style={[styles.doneButtonText, { color: '#1F1F1F' }]}>
              {t('confirmation.done')}
            </Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={[styles.backButtonText, { color: theme.colors.lime }]}>{t('back')}</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
            {t('title')}
          </Text>
          <View style={styles.spacer} />
        </View>

        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          {t('subtitle')}
        </Text>

        <View style={[styles.formCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <View style={{ paddingVertical: 14 }}>
            <CityAutocompleteInput
              value={fromCity}
              onChangeText={setFromCity}
              placeholder={t('leavingFromPlaceholder')}
              iconColor={theme.colors.lime}
            />
          </View>

          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

          <View style={{ paddingVertical: 14 }}>
            <CityAutocompleteInput
              value={toCity}
              onChangeText={setToCity}
              placeholder={t('goingToPlaceholder')}
              iconColor="#FF6B6B"
            />
          </View>

          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

          <TouchableOpacity style={styles.dateRow} onPress={() => setShowCalendar(true)}>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 16 }}>📅</Text>
            <Text style={[styles.dateLabel, { color: theme.colors.textSecondary }]}>{t('date')}</Text>
            <Text style={[styles.dateValue, { color: theme.colors.textPrimary }]}>
              {desiredDate ? formatDateDisplay(desiredDate) : t('selectDate')}
            </Text>
          </TouchableOpacity>

          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

          <View style={styles.seatsRow}>
            <Text style={[styles.seatsLabel, { color: theme.colors.textSecondary }]}>{t('seats')}</Text>
            <View style={styles.stepper}>
              <TouchableOpacity
                onPress={() => setSeats(Math.max(MIN_SEATS, seats - 1))}
                disabled={seats <= MIN_SEATS}
                style={styles.stepperButton}
              >
                <Text
                  style={[
                    styles.stepperIcon,
                    { color: seats <= MIN_SEATS ? theme.colors.textHint : theme.colors.textPrimary },
                  ]}
                >
                  −
                </Text>
              </TouchableOpacity>
              <Text style={[styles.seatsValue, { color: theme.colors.textPrimary }]}>{seats}</Text>
              <TouchableOpacity
                onPress={() => setSeats(Math.min(MAX_SEATS, seats + 1))}
                disabled={seats >= MAX_SEATS}
                style={styles.stepperButton}
              >
                <Text
                  style={[
                    styles.stepperIcon,
                    { color: seats >= MAX_SEATS ? theme.colors.textHint : theme.colors.lime },
                  ]}
                >
                  +
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

          <View style={styles.priceRow}>
            <Text style={[styles.priceLabel, { color: theme.colors.textSecondary }]}>
              {t('maxPrice')}
            </Text>
            <View style={styles.priceInputWrap}>
              <Text style={[styles.dollarSign, { color: theme.colors.lime }]}>$</Text>
              <TextInput
                style={[styles.priceInput, { color: theme.colors.textPrimary }]}
                placeholder="25.00"
                placeholderTextColor={theme.colors.textHint}
                value={maxPrice}
                onChangeText={setMaxPrice}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
        </View>

        <View style={[styles.formCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]}>
            {t('rideType.title')}
          </Text>
          <TouchableOpacity
            onPress={() => setRideType('shared')}
            style={[
              styles.rideTypeOption,
              { borderColor: rideType === 'shared' ? theme.colors.lime : theme.colors.border },
            ]}
          >
            <Text style={[styles.rideTypeOptionTitle, { color: theme.colors.textPrimary }]}>
              {t('rideType.shared.title')}
            </Text>
            <Text style={[styles.rideTypeOptionSubtitle, { color: theme.colors.textSecondary }]}>
              {t('rideType.shared.subtitle')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setRideType('private')}
            style={[
              styles.rideTypeOption,
              { borderColor: rideType === 'private' ? theme.colors.lime : theme.colors.border },
            ]}
          >
            <Text style={[styles.rideTypeOptionTitle, { color: theme.colors.textPrimary }]}>
              {t('rideType.private.title')}
            </Text>
            <Text style={[styles.rideTypeOptionSubtitle, { color: theme.colors.textSecondary }]}>
              {t('rideType.private.subtitle')}
            </Text>
          </TouchableOpacity>
          {rideType === 'private' && (
            <Text style={[styles.rideTypeHint, { color: theme.colors.textSecondary }]}>
              {t('rideType.perSeatNote')}
            </Text>
          )}
        </View>

        <TouchableOpacity
          onPress={handleSubmit}
          style={[styles.submitButton, { backgroundColor: theme.colors.lime, opacity: isSubmitting ? 0.6 : 1 }]}
          disabled={isSubmitting}
          activeOpacity={0.85}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="#1F1F1F" />
          ) : (
            <Text style={[styles.submitButtonText, { color: '#1F1F1F' }]}>
              {t('submitButton')}
            </Text>
          )}
        </TouchableOpacity>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {showCalendar && (
        <View style={[styles.modalOverlay, { backgroundColor: 'rgba(0, 0, 0, 0.5)' }]}>
          <View style={styles.modalContent}>
            <MonthlyCalendar
              onDateSelect={handleCalendarDateSelect}
              selectedDate={desiredDate ?? new Date()}
              minimumDate={new Date()}
            />
            <TouchableOpacity
              onPress={() => setShowCalendar(false)}
              style={[styles.modalCloseButton, { backgroundColor: theme.colors.lime }]}
            >
              <Text style={[styles.modalCloseButtonText, { color: '#1F1F1F' }]}>{t('close')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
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
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  spacer: {
    width: 40,
  },
  subtitle: {
    fontSize: 13,
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  formCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderWidth: 1,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  divider: {
    height: 1,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  dateLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  dateValue: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 'auto',
  },
  seatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  seatsLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  stepperButton: {
    width: 28,
    alignItems: 'center',
  },
  stepperIcon: {
    fontSize: 20,
    fontWeight: '700',
  },
  seatsValue: {
    fontSize: 16,
    fontWeight: '700',
    minWidth: 16,
    textAlign: 'center',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  priceLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  priceInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dollarSign: {
    fontSize: 16,
    fontWeight: '700',
    marginRight: 2,
  },
  priceInput: {
    fontSize: 16,
    fontWeight: '600',
    minWidth: 70,
    textAlign: 'right',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    paddingTop: 14,
    paddingBottom: 10,
  },
  rideTypeOption: {
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  rideTypeOptionTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 3,
  },
  rideTypeOptionSubtitle: {
    fontSize: 12,
    lineHeight: 17,
  },
  rideTypeHint: {
    fontSize: 11,
    lineHeight: 15,
    paddingBottom: 14,
  },
  submitButton: {
    marginHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  bottomSpacer: {
    height: 20,
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalContent: {
    width: '90%',
    maxWidth: 360,
    gap: 12,
  },
  modalCloseButton: {
    paddingVertical: 12,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCloseButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  confirmationContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  confirmationIcon: {
    fontSize: 56,
    marginBottom: 16,
  },
  confirmationTitle: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  confirmationSubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 32,
  },
  doneButton: {
    paddingVertical: 14,
    paddingHorizontal: 48,
    borderRadius: 12,
  },
  doneButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
