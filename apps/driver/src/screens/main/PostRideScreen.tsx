import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme/ThemeProvider';
import { useSessionStore } from '../../store/session.store';
import { createRide, getDriverProfile, fulfillRideRequest } from '@companion/shared';

import { RouteCard } from '../../components/post-ride/RouteCard';
import { DateTimeCard } from '../../components/post-ride/DateTimeCard';
import { PricingSeatsCard } from '../../components/post-ride/PricingSeatsCard';
import { VehicleCard } from '../../components/post-ride/VehicleCard';
import { ComfortLevelSelector, type ComfortLevel } from '../../components/post-ride/ComfortLevelSelector';
import { AmenitiesSelector } from '../../components/post-ride/AmenitiesSelector';

function defaultDeparture() {
  const d = new Date();
  d.setMinutes(0, 0, 0);
  d.setHours(d.getHours() + 1);
  return d;
}

function SectionLabel({ children }: { children: string }) {
  const theme = useTheme();
  return (
    <Text style={[styles.sectionLabel, { color: theme.colors.textPrimary }]}>{children}</Text>
  );
}

export function PostRideScreen({ route }: any) {
  const theme = useTheme();
  const { t } = useTranslation('postRide');
  const insets = useSafeAreaInsets();
  const driverId = useSessionStore((s) => s.driverId);

  // Prefilled when arriving from a passenger's ride request (Requests tab
  // on IncomingOffersScreen, "Post a ride for this"). Kept as state (not
  // read directly from route.params) so it clears after one use and a
  // second post in the same visit doesn't re-fulfill the same request.
  const prefill = route?.params;
  const [fulfillingRequestId, setFulfillingRequestId] = useState<string | undefined>(
    prefill?.fulfillingRequestId
  );

  const [origin, setOrigin] = useState(prefill?.from ?? '');
  const [destination, setDestination] = useState(prefill?.to ?? '');
  const [departure, setDeparture] = useState(
    prefill?.desiredDepartureTime ? new Date(prefill.desiredDepartureTime) : defaultDeparture()
  );
  // Arrival is an estimate the system computes — the driver has no way of
  // knowing the actual arrival time, so it's never independently editable.
  const estimatedArrival = useMemo(() => new Date(departure.getTime() + 3600000), [departure]);
  const [pricePerSeat, setPricePerSeat] = useState('');
  const [seats, setSeats] = useState(prefill?.seats ?? 4);
  const [comfortLevel, setComfortLevel] = useState<ComfortLevel>('economy');
  const [amenities, setAmenities] = useState<string[]>([]);

  const [vehicleType, setVehicleType] = useState<string | null>(null);
  const [licensePlate, setLicensePlate] = useState<string | null>(null);
  const [isLoadingVehicle, setIsLoadingVehicle] = useState(true);

  const [isPosting, setIsPosting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadVehicle = async () => {
      if (!driverId) return;
      try {
        const response = await getDriverProfile(driverId);
        if (response.data) {
          setVehicleType(response.data.vehicle_type);
          setLicensePlate(response.data.license_plate);
        }
      } catch (err) {
        console.error('Failed to load vehicle info:', err);
      } finally {
        setIsLoadingVehicle(false);
      }
    };
    loadVehicle();
  }, [driverId]);

  const handleSwap = () => {
    setOrigin(destination);
    setDestination(origin);
  };

  const toggleAmenity = (amenity: string) => {
    setAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity]
    );
  };

  const resetForm = () => {
    setOrigin('');
    setDestination('');
    setDeparture(defaultDeparture());
    setPricePerSeat('');
    setSeats(4);
    setComfortLevel('economy');
    setAmenities([]);
  };

  const handlePostRide = async () => {
    if (!origin.trim() || !destination.trim()) {
      setError(t('errorMissingRoute'));
      return;
    }
    if (origin.trim().toLowerCase() === destination.trim().toLowerCase()) {
      setError(t('errorSameRoute'));
      return;
    }
    const price = parseFloat(pricePerSeat);
    if (!pricePerSeat.trim() || isNaN(price) || price <= 0) {
      setError(t('errorInvalidPrice'));
      return;
    }
    setIsPosting(true);
    setError('');

    try {
      if (!driverId) throw new Error(t('errorMissingDriverId'));

      const response = await createRide(driverId, {
        from_location: origin.trim(),
        to_location: destination.trim(),
        departure_time: departure.toISOString(),
        arrival_time: estimatedArrival.toISOString(),
        seats_available: seats,
        price_per_seat: price,
        base_price: price * 1.2,
        comfort_level: comfortLevel,
        amenities,
      });

      if (response.error) throw response.error;

      if (fulfillingRequestId && response.data) {
        // Additive, best-effort: the ride itself is already posted at this
        // point regardless of whether linking it back to the request succeeds.
        const fulfillResult = await fulfillRideRequest(fulfillingRequestId, response.data.id);
        if (fulfillResult.error) {
          console.error('Failed to link posted ride to request:', fulfillResult.error);
        }
        setFulfillingRequestId(undefined);
      }

      Alert.alert(t('successTitle'), t('successMessage'));
      resetForm();
    } catch (err: any) {
      setError(err?.message || t('errorFallback'));
    } finally {
      setIsPosting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: 20 + insets.top }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.textPrimary }]}>{t('title')}</Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            {t('subtitle')}
          </Text>
        </View>

        {error ? (
          <View style={[styles.errorBox, { backgroundColor: theme.colors.error + '20' }]}>
            <Text style={[styles.errorText, { color: theme.colors.error }]}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.section}>
          <SectionLabel>{t('sectionWhere')}</SectionLabel>
          <RouteCard
            origin={origin}
            destination={destination}
            onOriginChange={setOrigin}
            onDestinationChange={setDestination}
            onSwap={handleSwap}
            editable={!isPosting}
          />
        </View>

        <View style={styles.section}>
          <SectionLabel>{t('sectionWhen')}</SectionLabel>
          <DateTimeCard
            departure={departure}
            estimatedArrival={estimatedArrival}
            onDepartureChange={setDeparture}
          />
        </View>

        <View style={styles.section}>
          <SectionLabel>{t('sectionPriceSeats')}</SectionLabel>
          <PricingSeatsCard
            pricePerSeat={pricePerSeat}
            onPricePerSeatChange={setPricePerSeat}
            seats={seats}
            onSeatsChange={setSeats}
          />
        </View>

        <View style={styles.section}>
          <SectionLabel>{t('sectionVehicle')}</SectionLabel>
          <VehicleCard
            vehicleType={vehicleType}
            licensePlate={licensePlate}
            isLoading={isLoadingVehicle}
          />
        </View>

        <View style={styles.section}>
          <SectionLabel>{t('sectionComfort')}</SectionLabel>
          <ComfortLevelSelector value={comfortLevel} onChange={setComfortLevel} />
        </View>

        <View style={styles.section}>
          <SectionLabel>{t('sectionAmenities')}</SectionLabel>
          <AmenitiesSelector selected={amenities} onToggle={toggleAmenity} />
        </View>

        <TouchableOpacity
          onPress={handlePostRide}
          disabled={isPosting}
          style={[
            styles.button,
            { backgroundColor: isPosting ? theme.colors.lime + '80' : theme.colors.lime },
          ]}
        >
          {isPosting ? (
            <ActivityIndicator color="#1F1F1F" />
          ) : (
            <Text style={styles.buttonText}>{t('postButton')}</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  errorBox: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 20,
  },
  errorText: {
    fontSize: 14,
    fontWeight: '500',
  },
  section: {
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 12,
  },
  button: {
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F1F1F',
  },
});
