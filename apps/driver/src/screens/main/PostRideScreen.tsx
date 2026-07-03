import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
  Alert,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '../../theme/ThemeProvider';
import { useSessionStore } from '../../store/session.store';
import { createRide, getDriverProfile } from '@companion/shared';

interface DriverVehicle {
  vehicle_type: string;
  license_plate: string;
}

export function PostRideScreen({ navigation }: any) {
  const theme = useTheme();
  const userId = useSessionStore((s) => s.userId);
  const driverId = useSessionStore((s) => s.driverId);

  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [departureDate, setDepartureDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [seats, setSeats] = useState('4');
  const [farePerSeat, setFarePerSeat] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [vehicle, setVehicle] = useState<DriverVehicle | null>(null);

  useEffect(() => {
    loadVehicleInfo();
  }, []);

  const loadVehicleInfo = async () => {
    try {
      if (!driverId) return;
      const response = await getDriverProfile(driverId);
      if (response.data) {
        setVehicle(response.data);
        setVehicleType(response.data.vehicle_type || '');
      }
    } catch (err) {
      console.error('Failed to load vehicle info:', err);
    }
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (selectedDate) {
      setDepartureDate(selectedDate);
    }
  };

  const handlePostRide = async () => {
    if (!origin.trim() || !destination.trim() || !farePerSeat.trim()) {
      setError('Please fill in all required fields');
      return;
    }

    if (parseInt(seats, 10) < 1 || parseInt(seats, 10) > 8) {
      setError('Seats must be between 1 and 8');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      if (!driverId) throw new Error('Driver ID not found');

      const numSeats = parseInt(seats, 10);
      const pricePerSeat = parseFloat(farePerSeat);
      const basePrice = pricePerSeat * 1.2; // Add 20% base price

      const response = await createRide(driverId, {
        from_location: origin,
        to_location: destination,
        departure_time: departureDate.toISOString(),
        arrival_time: new Date(departureDate.getTime() + 3600000).toISOString(), // Add 1 hour for arrival
        seats_available: numSeats,
        price_per_seat: pricePerSeat,
        base_price: basePrice,
      });

      if (response.error) throw response.error;

      Alert.alert('Success', 'Ride posted! Passengers can now see and book your ride.');
      setOrigin('');
      setDestination('');
      setSeats('4');
      setFarePerSeat('');
      setDepartureDate(new Date());
    } catch (err: any) {
      setError(err?.message || 'Failed to post ride. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Post a Ride</Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            Share your ride and earn money
          </Text>
        </View>

        {error ? (
          <View style={[styles.errorBox, { backgroundColor: theme.colors.error + '20' }]}>
            <Text style={[styles.errorText, { color: theme.colors.error }]}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.formContainer}>
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: theme.colors.textPrimary }]}>From</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  color: theme.colors.textPrimary,
                },
              ]}
              placeholder="Pickup location"
              placeholderTextColor={theme.colors.textSecondary}
              value={origin}
              onChangeText={setOrigin}
              editable={!isLoading}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: theme.colors.textPrimary }]}>To</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  color: theme.colors.textPrimary,
                },
              ]}
              placeholder="Destination"
              placeholderTextColor={theme.colors.textSecondary}
              value={destination}
              onChangeText={setDestination}
              editable={!isLoading}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: theme.colors.textPrimary }]}>Departure Date & Time</Text>
            <TouchableOpacity
              onPress={() => setShowDatePicker(true)}
              disabled={isLoading}
              style={[
                styles.dateButton,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <Text style={[styles.dateButtonText, { color: theme.colors.textPrimary }]}>
                {departureDate.toLocaleString()}
              </Text>
            </TouchableOpacity>

            {showDatePicker && (
              <DateTimePicker
                value={departureDate}
                mode="datetime"
                display="spinner"
                onChange={handleDateChange}
              />
            )}
          </View>

          <View style={styles.rowContainer}>
            <View style={[styles.inputGroup, styles.flex]}>
              <Text style={[styles.label, { color: theme.colors.textPrimary }]}>Available Seats</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                    color: theme.colors.textPrimary,
                  },
                ]}
                placeholder="4"
                placeholderTextColor={theme.colors.textSecondary}
                value={seats}
                onChangeText={setSeats}
                keyboardType="number-pad"
                editable={!isLoading}
              />
            </View>

            <View style={[styles.inputGroup, styles.flex]}>
              <Text style={[styles.label, { color: theme.colors.textPrimary }]}>Fare per Seat</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                    color: theme.colors.textPrimary,
                  },
                ]}
                placeholder="25.00"
                placeholderTextColor={theme.colors.textSecondary}
                value={farePerSeat}
                onChangeText={setFarePerSeat}
                keyboardType="decimal-pad"
                editable={!isLoading}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: theme.colors.textPrimary }]}>Vehicle</Text>
            <View
              style={[
                styles.vehicleDisplay,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <Text style={[styles.vehicleText, { color: theme.colors.textPrimary }]}>
                {vehicleType && vehicle ? `${vehicleType.toUpperCase()} • ${vehicle.license_plate}` : 'Loading...'}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={handlePostRide}
            disabled={isLoading}
            style={[
              styles.button,
              {
                backgroundColor: isLoading ? theme.colors.lime + '80' : theme.colors.lime,
              },
            ]}
          >
            {isLoading ? (
              <ActivityIndicator color="#1F1F1F" />
            ) : (
              <Text style={[styles.buttonText, { color: '#1F1F1F' }]}>Post Ride</Text>
            )}
          </TouchableOpacity>
        </View>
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
    paddingVertical: 20,
  },
  header: {
    marginBottom: 30,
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
    marginBottom: 24,
  },
  errorText: {
    fontSize: 14,
    fontWeight: '500',
  },
  formContainer: {
    gap: 20,
    marginBottom: 30,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    height: 56,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  dateButton: {
    height: 56,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  dateButtonText: {
    fontSize: 16,
  },
  rowContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  flex: {
    flex: 1,
  },
  vehicleDisplay: {
    height: 56,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  vehicleText: {
    fontSize: 16,
    fontWeight: '500',
  },
  button: {
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
