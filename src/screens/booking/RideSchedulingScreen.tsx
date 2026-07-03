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

interface ScheduledRide {
  id: string;
  from: string;
  to: string;
  date: string;
  time: string;
  status: 'scheduled' | 'driver_assigned' | 'completed';
  driver?: string;
  price: number;
}

export function RideSchedulingScreen({ navigation }: any) {
  const theme = useTheme();
  const [tab, setTab] = useState<'schedule' | 'upcoming'>('schedule');
  const [fromLocation, setFromLocation] = useState('123 Main St, Philadelphia');
  const [toLocation, setToLocation] = useState('456 Office Ave, Philadelphia');
  const [date, setDate] = useState('2026-07-10');
  const [time, setTime] = useState('09:00 AM');
  const [notes, setNotes] = useState('');

  const [scheduledRides, setScheduledRides] = useState<ScheduledRide[]>([
    {
      id: '1',
      from: 'Home',
      to: 'Work',
      date: '2026-07-10',
      time: '09:00 AM',
      status: 'scheduled',
      price: 18.50,
    },
    {
      id: '2',
      from: 'Work',
      to: 'Downtown',
      date: '2026-07-12',
      time: '05:30 PM',
      status: 'driver_assigned',
      driver: 'Mike Johnson',
      price: 12.30,
    },
  ]);

  const handleScheduleRide = () => {
    if (!fromLocation || !toLocation) {
      Alert.alert('Error', 'Please enter both locations');
      return;
    }

    const newRide: ScheduledRide = {
      id: `${Date.now()}`,
      from: fromLocation.split(',')[0],
      to: toLocation.split(',')[0],
      date,
      time,
      status: 'scheduled',
      price: Math.random() * 30 + 10,
    };

    setScheduledRides([...scheduledRides, newRide]);
    Alert.alert('Success', `Ride scheduled for ${date} at ${time}`);
    setFromLocation('');
    setToLocation('');
  };

  const handleCancelRide = (id: string) => {
    Alert.alert('Cancel Ride', 'Cancel this scheduled ride?', [
      { text: 'Keep It', style: 'cancel' },
      {
        text: 'Cancel Ride',
        style: 'destructive',
        onPress: () => {
          setScheduledRides(scheduledRides.filter((r) => r.id !== id));
          Alert.alert('Cancelled', 'Ride has been cancelled');
        },
      },
    ]);
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
      >
        {/* Header */}
        <View
          style={[
            styles.header,
            { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border },
          ]}
        >
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={[styles.backButton, { color: theme.colors.textPrimary }]}>
              ← Back
            </Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
            Schedule Ride
          </Text>
          <View style={{ width: 50 }} />
        </View>

        {/* Tab Navigation */}
        <View
          style={[
            styles.tabContainer,
            { backgroundColor: theme.colors.background },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.tab,
              tab === 'schedule' && [
                styles.tabActive,
                { backgroundColor: theme.colors.lime },
              ],
            ]}
            onPress={() => setTab('schedule')}
          >
            <Text
              style={[
                styles.tabText,
                tab === 'schedule'
                  ? { color: '#1F1F1F', fontWeight: '700' }
                  : { color: theme.colors.textSecondary },
              ]}
            >
              Schedule New
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tab,
              tab === 'upcoming' && [
                styles.tabActive,
                { backgroundColor: theme.colors.lime },
              ],
            ]}
            onPress={() => setTab('upcoming')}
          >
            <Text
              style={[
                styles.tabText,
                tab === 'upcoming'
                  ? { color: '#1F1F1F', fontWeight: '700' }
                  : { color: theme.colors.textSecondary },
              ]}
            >
              Scheduled ({scheduledRides.length})
            </Text>
          </TouchableOpacity>
        </View>

        {tab === 'schedule' ? (
          <>
            {/* Schedule Form */}
            <View style={styles.section}>
              <Text style={[styles.sectionHeader, { color: theme.colors.textSecondary }]}>
                BOOKING DETAILS
              </Text>

              <View style={styles.formGroup}>
                <Text style={[styles.label, { color: theme.colors.textPrimary }]}>
                  Pickup Location
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.colors.surface,
                      color: theme.colors.textPrimary,
                      borderColor: theme.colors.border,
                    },
                  ]}
                  placeholder="Enter pickup location"
                  placeholderTextColor={theme.colors.textHint}
                  value={fromLocation}
                  onChangeText={setFromLocation}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={[styles.label, { color: theme.colors.textPrimary }]}>
                  Destination
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.colors.surface,
                      color: theme.colors.textPrimary,
                      borderColor: theme.colors.border,
                    },
                  ]}
                  placeholder="Enter destination"
                  placeholderTextColor={theme.colors.textHint}
                  value={toLocation}
                  onChangeText={setToLocation}
                />
              </View>

              <View style={styles.formRow}>
                <View style={[styles.formGroup, { flex: 1 }]}>
                  <Text style={[styles.label, { color: theme.colors.textPrimary }]}>
                    Date
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.colors.surface,
                        color: theme.colors.textPrimary,
                        borderColor: theme.colors.border,
                      },
                    ]}
                    placeholder="2026-07-10"
                    value={date}
                    onChangeText={setDate}
                  />
                </View>
                <View style={[styles.formGroup, { flex: 1, marginLeft: 12 }]}>
                  <Text style={[styles.label, { color: theme.colors.textPrimary }]}>
                    Time
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.colors.surface,
                        color: theme.colors.textPrimary,
                        borderColor: theme.colors.border,
                      },
                    ]}
                    placeholder="09:00 AM"
                    value={time}
                    onChangeText={setTime}
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={[styles.label, { color: theme.colors.textPrimary }]}>
                  Notes (Optional)
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    styles.inputMultiline,
                    {
                      backgroundColor: theme.colors.surface,
                      color: theme.colors.textPrimary,
                      borderColor: theme.colors.border,
                    },
                  ]}
                  placeholder="Add special requests or notes"
                  placeholderTextColor={theme.colors.textHint}
                  value={notes}
                  onChangeText={setNotes}
                  multiline
                  maxLength={300}
                />
              </View>

              <TouchableOpacity
                style={[styles.submitButton, { backgroundColor: theme.colors.lime }]}
                onPress={handleScheduleRide}
              >
                <Text style={styles.submitButtonText}>📅 Schedule Ride</Text>
              </TouchableOpacity>
            </View>

            {/* Benefits Card */}
            <View
              style={[
                styles.benefitsCard,
                {
                  backgroundColor: theme.colors.lime + '15',
                  borderColor: theme.colors.lime + '40',
                },
              ]}
            >
              <Text style={styles.benefitIcon}>✨</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.benefitTitle, { color: theme.colors.lime }]}>
                  Schedule Ahead
                </Text>
                <Text style={[styles.benefitText, { color: theme.colors.textPrimary }]}>
                  Get 5% discount on scheduled rides + guaranteed driver
                </Text>
              </View>
            </View>
          </>
        ) : (
          /* Scheduled Rides List */
          <View style={styles.section}>
            {scheduledRides.length > 0 ? (
              scheduledRides.map((ride) => (
                <View
                  key={ride.id}
                  style={[
                    styles.rideCard,
                    {
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.border,
                    },
                  ]}
                >
                  <View style={styles.rideHeader}>
                    <View>
                      <Text style={[styles.rideRoute, { color: theme.colors.textPrimary }]}>
                        {ride.from} → {ride.to}
                      </Text>
                      <Text style={[styles.rideDateTime, { color: theme.colors.textSecondary }]}>
                        {ride.date} at {ride.time}
                      </Text>
                    </View>
                    <View>
                      <Text style={[styles.ridePrice, { color: theme.colors.lime }]}>
                        ${ride.price.toFixed(2)}
                      </Text>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor:
                              ride.status === 'scheduled'
                                ? theme.colors.border
                                : theme.colors.lime,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusText,
                            {
                              color:
                                ride.status === 'scheduled'
                                  ? theme.colors.textSecondary
                                  : '#1F1F1F',
                            },
                          ]}
                        >
                          {ride.status === 'scheduled'
                            ? 'Scheduled'
                            : 'Driver Assigned'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {ride.driver && (
                    <View style={styles.driverInfo}>
                      <Text style={[styles.driverLabel, { color: theme.colors.textSecondary }]}>
                        Driver: {ride.driver}
                      </Text>
                    </View>
                  )}

                  <View style={styles.rideActions}>
                    <TouchableOpacity
                      style={[
                        styles.actionButton,
                        {
                          backgroundColor: theme.colors.lime,
                          borderColor: theme.colors.lime,
                        },
                      ]}
                    >
                      <Text style={styles.actionButtonText}>✓ Confirm</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.actionButton,
                        {
                          backgroundColor: 'transparent',
                          borderColor: theme.colors.error,
                          borderWidth: 1,
                        },
                      ]}
                      onPress={() => handleCancelRide(ride.id)}
                    >
                      <Text
                        style={[styles.actionButtonText, { color: theme.colors.error }]}
                      >
                        Cancel
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>📅</Text>
                <Text style={[styles.emptyText, { color: theme.colors.textPrimary }]}>
                  No scheduled rides
                </Text>
                <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
                  Schedule a ride in advance for better rates!
                </Text>
              </View>
            )}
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
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    fontSize: 14,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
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
  section: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  formGroup: {
    marginBottom: 16,
  },
  formRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  inputMultiline: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  submitButton: {
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  submitButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  benefitsCard: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginVertical: 20,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  benefitIcon: {
    fontSize: 28,
  },
  benefitTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  benefitText: {
    fontSize: 12,
    lineHeight: 16,
  },
  rideCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  rideHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  rideRoute: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  rideDateTime: {
    fontSize: 12,
  },
  ridePrice: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-end',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  driverInfo: {
    paddingVertical: 8,
    marginBottom: 8,
  },
  driverLabel: {
    fontSize: 12,
  },
  rideActions: {
    flexDirection: 'row',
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
    color: '#1F1F1F',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 13,
  },
  bottomSpacer: {
    height: 20,
  },
});
