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
import { MonthlyCalendar } from '@/components/MonthlyCalendar';

export function SearchScreen({ navigation }: any) {
  const theme = useTheme();
  const [fromCity, setFromCity] = useState('');
  const [toCity, setToCity] = useState('');
  const [selectedDate, setSelectedDate] = useState('3 Thu Jul');
  const [showCalendar, setShowCalendar] = useState(false);
  const [datePickerDate, setDatePickerDate] = useState(new Date(2026, 6, 3));

  const formatDateDisplay = (date: Date) => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${date.getDate()} ${days[date.getDay()]} ${months[date.getMonth()]}`;
  };

  const handleCalendarDateSelect = (date: Date) => {
    setDatePickerDate(date);
    setSelectedDate(formatDateDisplay(date));
    setShowCalendar(false);
  };

  const handleSearch = () => {
    if (!fromCity.trim()) {
      Alert.alert('Missing Info', 'Please enter your departure city');
      return;
    }
    if (!toCity.trim()) {
      Alert.alert('Missing Info', 'Please enter your destination city');
      return;
    }
    if (fromCity.trim().toLowerCase() === toCity.trim().toLowerCase()) {
      Alert.alert('Same Location', 'Departure and arrival cities must be different');
      return;
    }

    navigation.navigate('SearchResults', {
      from: fromCity.trim(),
      to: toCity.trim(),
      date: selectedDate,
    });
  };

  const handleSwapCities = () => {
    const temp = fromCity;
    setFromCity(toCity);
    setToCity(temp);
  };

  const recentSearches = [
    { from: 'Philadelphia', to: 'Baltimore' },
    { from: 'New York', to: 'Boston' },
    { from: 'Washington DC', to: 'Philadelphia' },
  ];

  return (
    <ScreenContainer edges={['top']}>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
            Find a Ride
          </Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            Enter your trip details
          </Text>
        </View>

        {/* Search Card */}
        <View style={[styles.searchCard, { backgroundColor: theme.colors.surface }]}>
          {/* From Input */}
          <View style={styles.inputRow}>
            <Text style={{ color: theme.colors.lime, fontSize: 18 }}>📍</Text>
            <TextInput
              style={[styles.searchInput, { color: theme.colors.textPrimary }]}
              placeholder="Leaving from..."
              placeholderTextColor={theme.colors.textHint}
              value={fromCity}
              onChangeText={setFromCity}
            />
          </View>

          {/* Divider with Swap Button */}
          <View style={styles.dividerWithSwap}>
            <View style={[styles.divider, { backgroundColor: theme.colors.border, flex: 1 }]} />
            <TouchableOpacity
              onPress={handleSwapCities}
              style={[styles.swapButton, { backgroundColor: theme.colors.lime }]}
            >
              <Text style={styles.swapButtonIcon}>⇅</Text>
            </TouchableOpacity>
            <View style={[styles.divider, { backgroundColor: theme.colors.border, flex: 1 }]} />
          </View>

          {/* To Input */}
          <View style={styles.inputRow}>
            <Text style={{ color: '#FF6B6B', fontSize: 18 }}>📍</Text>
            <TextInput
              style={[styles.searchInput, { color: theme.colors.textPrimary }]}
              placeholder="Going to..."
              placeholderTextColor={theme.colors.textHint}
              value={toCity}
              onChangeText={setToCity}
            />
          </View>

          {/* Divider */}
          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

          {/* Date Picker */}
          <TouchableOpacity
            style={styles.dateRow}
            onPress={() => setShowCalendar(true)}
          >
            <Text style={{ color: theme.colors.textSecondary, fontSize: 16 }}>📅</Text>
            <Text style={[styles.dateLabel, { color: theme.colors.textSecondary }]}>Date</Text>
            <Text style={[styles.dateValue, { color: theme.colors.textPrimary }]}>
              {selectedDate}
            </Text>
          </TouchableOpacity>

          {/* Search Button */}
          <TouchableOpacity
            onPress={handleSearch}
            style={[styles.searchButton, { backgroundColor: theme.colors.lime }]}
            activeOpacity={0.85}
          >
            <Text style={[styles.searchButtonText, { color: '#1F1F1F' }]}>
              🔍 Search Rides
            </Text>
          </TouchableOpacity>
        </View>

        {/* Recent Searches */}
        {recentSearches.length > 0 && (
          <View style={styles.recentSearchesSection}>
            <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
              Recent Searches
            </Text>

            {recentSearches.map((search, index) => (
              <TouchableOpacity
                key={index}
                style={[styles.recentSearchItem, { borderBottomColor: theme.colors.border }]}
                onPress={() => {
                  setFromCity(search.from);
                  setToCity(search.to);
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.recentSearchFrom, { color: theme.colors.textPrimary }]}>
                    {search.from}
                  </Text>
                  <Text style={[styles.recentSearchTo, { color: theme.colors.textSecondary }]}>
                    → {search.to}
                  </Text>
                </View>
                <Text style={[styles.recentSearchArrow, { color: theme.colors.lime }]}>›</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Popular Routes */}
        <View style={styles.popularRoutesSection}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
            Popular Routes
          </Text>

          <TouchableOpacity
            style={[styles.routeCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
            onPress={() => {
              setFromCity('New York');
              setToCity('Philadelphia');
            }}
          >
            <Text style={[styles.routeEmoji, { color: theme.colors.lime }]}>🚗</Text>
            <View>
              <Text style={[styles.routeName, { color: theme.colors.textPrimary }]}>
                New York → Philadelphia
              </Text>
              <Text style={[styles.routeInfo, { color: theme.colors.textSecondary }]}>
                ~2h • from $35
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.routeCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
            onPress={() => {
              setFromCity('Washington DC');
              setToCity('Baltimore');
            }}
          >
            <Text style={[styles.routeEmoji, { color: theme.colors.lime }]}>🚗</Text>
            <View>
              <Text style={[styles.routeName, { color: theme.colors.textPrimary }]}>
                Washington DC → Baltimore
              </Text>
              <Text style={[styles.routeInfo, { color: theme.colors.textSecondary }]}>
                ~1h • from $22
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.routeCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
            onPress={() => {
              setFromCity('Boston');
              setToCity('New York');
            }}
          >
            <Text style={[styles.routeEmoji, { color: theme.colors.lime }]}>🚗</Text>
            <View>
              <Text style={[styles.routeName, { color: theme.colors.textPrimary }]}>
                Boston → New York
              </Text>
              <Text style={[styles.routeInfo, { color: theme.colors.textSecondary }]}>
                ~4h • from $45
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Calendar Modal - shown when user clicks date */}
      {showCalendar && (
        <View style={[styles.modalOverlay, { backgroundColor: 'rgba(0, 0, 0, 0.5)' }]}>
          <View style={styles.modalContent}>
            <MonthlyCalendar
              onDateSelect={handleCalendarDateSelect}
              selectedDate={datePickerDate}
              minimumDate={new Date()}
            />
            <TouchableOpacity
              onPress={() => setShowCalendar(false)}
              style={[styles.modalCloseButton, { backgroundColor: theme.colors.lime }]}
            >
              <Text style={[styles.modalCloseButtonText, { color: '#1F1F1F' }]}>Close</Text>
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
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
  },
  searchCard: {
    marginHorizontal: 20,
    marginBottom: 24,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    paddingVertical: 8,
  },
  divider: {
    height: 1,
    marginVertical: 8,
  },
  dividerWithSwap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 4,
  },
  swapButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  swapButtonIcon: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    marginBottom: 12,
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
  searchButton: {
    paddingVertical: 14,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  searchButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  recentSearchesSection: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  recentSearchItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  recentSearchFrom: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  recentSearchTo: {
    fontSize: 12,
  },
  recentSearchArrow: {
    fontSize: 18,
    fontWeight: '600',
  },
  popularRoutesSection: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  routeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
    gap: 12,
  },
  routeEmoji: {
    fontSize: 20,
  },
  routeName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  routeInfo: {
    fontSize: 12,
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
});
