import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  TextInput,
  FlatList,
  Modal,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { useSessionStore } from '@/store/session.store';
import { ScreenContainer } from '@/components/ScreenContainer';
import { MonthlyCalendar } from '@/components/MonthlyCalendar';

interface Ride {
  id: string;
  from: string;
  to: string;
  time: string;
  price: number;
  rating: number;
  color: string;
  icon: string;
}

interface PopularRoute {
  id: string;
  from: string;
  to: string;
  price: number;
  tag: string;
  color: string;
}

const LEAVING_SOON: Ride[] = [
  {
    id: '1',
    from: 'Philadelphia',
    to: 'Baltimore',
    time: '11:00 AM',
    price: 28,
    rating: 5.0,
    color: '#007A7A',
    icon: '📍',
  },
  {
    id: '2',
    from: 'New York',
    to: 'Philadelphia',
    time: '12:30 PM',
    price: 38,
    rating: 4.9,
    color: '#A0483D',
    icon: '📍',
  },
  {
    id: '3',
    from: 'Washington DC',
    to: 'Baltimore',
    time: '1:00 PM',
    price: 22,
    rating: 4.8,
    color: '#5C3D8F',
    icon: '📍',
  },
];

const POPULAR_ROUTES: PopularRoute[] = [
  { id: '1', from: 'New York', to: 'Philadelphia', price: 38, tag: 'Most Popular', color: '#1A1A1A' },
  { id: '2', from: 'Philadelphia', to: 'New Jersey', price: 22, tag: 'Northeast Corridor', color: '#00B4D8' },
  { id: '3', from: 'New Jersey', to: 'New York', price: 18, tag: 'Quick Commute', color: '#2D6A4F' },
];

const AVAILABLE_CITIES = ['Philadelphia', 'New York', 'New Jersey'];

export function HomeScreen({ navigation }: any) {
  const theme = useTheme();
  const { avatarUri, firstName } = useSessionStore();
  const [fromCity, setFromCity] = useState('');
  const [toCity, setToCity] = useState('');
  const [fromSuggestions, setFromSuggestions] = useState<string[]>([]);
  const [toSuggestions, setToSuggestions] = useState<string[]>([]);
  const [showFromSuggestions, setShowFromSuggestions] = useState(false);
  const [showToSuggestions, setShowToSuggestions] = useState(false);
  const [seats, setSeats] = useState(1);
  const [selectedDate, setSelectedDate] = useState('3 Thu Jul');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [datePickerDate, setDatePickerDate] = useState(new Date(2026, 6, 3));

  const handleFromCityChange = (text: string) => {
    setFromCity(text);
    if (text.trim()) {
      const filtered = AVAILABLE_CITIES.filter((city) =>
        city.toLowerCase().includes(text.toLowerCase())
      );
      setFromSuggestions(filtered);
      setShowFromSuggestions(filtered.length > 0);
    } else {
      setFromSuggestions([]);
      setShowFromSuggestions(false);
    }
  };

  const handleToCityChange = (text: string) => {
    setToCity(text);
    if (text.trim()) {
      const filtered = AVAILABLE_CITIES.filter((city) =>
        city.toLowerCase().includes(text.toLowerCase())
      );
      setToSuggestions(filtered);
      setShowToSuggestions(filtered.length > 0);
    } else {
      setToSuggestions([]);
      setShowToSuggestions(false);
    }
  };

  const selectFromCity = (city: string) => {
    setFromCity(city);
    setShowFromSuggestions(false);
  };

  const selectToCity = (city: string) => {
    setToCity(city);
    setShowToSuggestions(false);
  }

  const formatDateDisplay = (date: Date) => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${date.getDate()} ${days[date.getDay()]} ${months[date.getMonth()]}`;
  };

  const handleCalendarDateSelect = (date: Date) => {
    setDatePickerDate(date);
    setSelectedDate(formatDateDisplay(date));
    setShowDatePicker(false);
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    const name = firstName || 'Traveler';
    if (hour < 12) return `Good morning, ${name}`;
    if (hour < 17) return `Good afternoon, ${name}`;
    return `Good evening, ${name}`;
  };

  const handleSearch = () => {
    if (!fromCity.trim() || !toCity.trim()) {
      Alert.alert('Error', 'Please enter both cities');
      return;
    }
    navigation.navigate('SearchTab', { screen: 'SearchResults', params: { from: fromCity, to: toCity } });
  };

  const handlePostRequest = () => {
    Alert.alert('Post Request', 'Drivers heading your way can accept');
  };

  const handleNotifications = () => {
    navigation.getParent()?.getParent()?.navigate('Notifications');
  };

  const handleProfile = () => {
    navigation.navigate('ProfileTab', { screen: 'ProfileEdit' });
  };

  return (
    <ScreenContainer edges={['top']}>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
      >
        {/* Header Section - Premium Design */}
        <View style={styles.header}>
          <View style={styles.logoSection}>
            <View style={[styles.logoBadge, { backgroundColor: theme.colors.lime }]}>
              <Image
                source={require('@/../assets/images/logo.png')}
                style={styles.roundLogoImage}
                resizeMode="contain"
              />
            </View>
            <View>
              <Text style={[styles.appName, { color: theme.colors.textPrimary }]}>Companion</Text>
              <Text style={[styles.appTagline, { color: theme.colors.textSecondary }]}>Ride Together</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity onPress={handleNotifications} style={[styles.notificationBadge, { backgroundColor: theme.colors.surface }]}>
              <Text style={styles.notificationIcon}>🔔</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleProfile}>
              {avatarUri ? (
                <Image
                  source={{ uri: avatarUri }}
                  style={[styles.avatar, { borderColor: theme.colors.lime }]}
                />
              ) : (
                <View style={[styles.avatar, { backgroundColor: theme.colors.lime, borderColor: theme.colors.lime }]}>
                  <Text style={styles.avatarText}>{firstName?.charAt(0) || 'U'}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Greeting Section */}
        <View style={styles.greetingSection}>
          <Text style={[styles.greeting, { color: theme.colors.textPrimary }]}>
            {getGreeting()} 👋
          </Text>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <Text style={[styles.statItem, { color: theme.colors.textSecondary }]}>
            🚗 0 trips
          </Text>
          <Text style={[styles.statItem, { color: theme.colors.textSecondary }]}>
            ⭐ 4.9
          </Text>
          <Text style={[styles.statItem, { color: theme.colors.textSecondary }]}>
            📅 Since 2026
          </Text>
        </View>

        {/* Search Card - Premium Design */}
        <View style={[styles.searchCard, { backgroundColor: '#1A1A1A' }]}>
          {/* From Section */}
          <View style={styles.locationSection}>
            <Text style={styles.locationLabel}>Leaving from</Text>
            <View style={[styles.inputRow, { backgroundColor: '#2A2A2A' }]}>
              <Text style={styles.locationIcon}>📍</Text>
              <TextInput
                style={[styles.searchInput, { color: '#FFFFFF' }]}
                placeholder="Enter pickup location"
                placeholderTextColor="#888888"
                value={fromCity}
                onChangeText={handleFromCityChange}
                onFocus={() => fromCity && setShowFromSuggestions(true)}
              />
            </View>

            {/* From City Suggestions */}
            {showFromSuggestions && fromSuggestions.length > 0 && (
              <View style={[styles.suggestionsDropdown, { backgroundColor: '#2A2A2A', borderColor: '#333333' }]}>
                {fromSuggestions.map((city, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.suggestionItem,
                      { borderBottomColor: '#333333', borderBottomWidth: index < fromSuggestions.length - 1 ? 1 : 0 },
                    ]}
                    onPress={() => selectFromCity(city)}
                  >
                    <Text style={[styles.suggestionText, { color: '#FFFFFF' }]}>📍 {city}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Divider */}
          <View style={[styles.divider, { backgroundColor: '#333333' }]} />

          {/* To Section */}
          <View style={styles.locationSection}>
            <Text style={styles.locationLabel}>Going to</Text>
            <View style={[styles.inputRow, { backgroundColor: '#2A2A2A' }]}>
              <Text style={styles.locationIcon}>🎯</Text>
              <TextInput
                style={[styles.searchInput, { color: '#FFFFFF' }]}
                placeholder="Enter destination"
                placeholderTextColor="#888888"
                value={toCity}
                onChangeText={handleToCityChange}
                onFocus={() => toCity && setShowToSuggestions(true)}
              />
            </View>

            {/* To City Suggestions */}
            {showToSuggestions && toSuggestions.length > 0 && (
              <View style={[styles.suggestionsDropdown, { backgroundColor: '#2A2A2A', borderColor: '#333333' }]}>
                {toSuggestions.map((city, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.suggestionItem,
                      { borderBottomColor: '#333333', borderBottomWidth: index < toSuggestions.length - 1 ? 1 : 0 },
                    ]}
                    onPress={() => selectToCity(city)}
                  >
                    <Text style={[styles.suggestionText, { color: '#FFFFFF' }]}>🎯 {city}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Date and Seats Row */}
          <View style={styles.dateSeatsRow}>
            <TouchableOpacity
              style={[styles.dateSection, { backgroundColor: '#2A2A2A', borderRadius: 12, padding: 12 }]}
              onPress={() => setShowDatePicker(true)}
            >
              <Text style={[styles.label, { color: '#AAAAAA' }]}>Date</Text>
              <Text style={[styles.dateValue, { color: '#FFFFFF' }]}>
                {selectedDate}
              </Text>
            </TouchableOpacity>
            <View style={[styles.seatsSection, { backgroundColor: '#2A2A2A', borderRadius: 12, padding: 12 }]}>
              <Text style={[styles.label, { color: '#AAAAAA' }]}>Seats</Text>
              <View style={styles.seatsControl}>
                <TouchableOpacity
                  onPress={() => seats > 1 && setSeats(seats - 1)}
                  style={[styles.seatButton, { backgroundColor: '#333333' }]}
                >
                  <Text style={[styles.seatButtonText, { color: '#FFFFFF' }]}>−</Text>
                </TouchableOpacity>
                <Text style={[styles.seatsValue, { color: '#FFFFFF' }]}>
                  {seats}
                </Text>
                <TouchableOpacity
                  onPress={() => seats < 4 && setSeats(seats + 1)}
                  style={[styles.seatButton, { backgroundColor: '#333333' }]}
                >
                  <Text style={[styles.seatButtonText, { color: '#FFFFFF' }]}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Find Rides Button */}
          <TouchableOpacity
            onPress={handleSearch}
            style={[styles.findRidesBtn, { backgroundColor: theme.colors.lime }]}
            activeOpacity={0.85}
          >
            <Text style={[styles.findRidesBtnText, { color: '#1F1F1F' }]}>
              🔍 Find Rides
            </Text>
          </TouchableOpacity>
        </View>

        {/* Post Request Card */}
        <TouchableOpacity
          onPress={handlePostRequest}
          activeOpacity={0.7}
          style={[styles.postCard, { backgroundColor: theme.colors.lime }]}
        >
          <View style={styles.postCardContent}>
            <Text style={styles.postIcon}>📢</Text>
            <View style={styles.postTextSection}>
              <Text style={[styles.postTitle, { color: '#1F1F1F' }]}>
                Need a ride? Post a request
              </Text>
              <Text style={[styles.postSubtitle, { color: '#1F1F1F' }]}>
                Drivers heading your way can accept
              </Text>
            </View>
          </View>
          <Text style={styles.postArrow}>›</Text>
        </TouchableOpacity>

        {/* Quick Actions - 2x2 Grid */}
        <View style={styles.quickActionsGrid}>
          <TouchableOpacity
            onPress={() => navigation.navigate('SearchTab', { screen: 'SearchResults', params: { from: fromCity, to: toCity } })}
            style={[styles.quickActionBtn, { backgroundColor: theme.colors.lime + '25' }]}
          >
            <Text style={styles.quickActionIcon}>🔍</Text>
            <Text style={[styles.quickActionText, { color: theme.colors.textPrimary }]}>Search</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handlePostRequest}
            style={[styles.quickActionBtn, { backgroundColor: theme.colors.lime + '25' }]}
          >
            <Text style={styles.quickActionIcon}>📢</Text>
            <Text style={[styles.quickActionText, { color: theme.colors.textPrimary }]}>Request</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => Alert.alert('My Requests')}
            style={[styles.quickActionBtn, { backgroundColor: theme.colors.lime + '25' }]}
          >
            <Text style={styles.quickActionIcon}>📋</Text>
            <Text style={[styles.quickActionText, { color: theme.colors.textPrimary }]}>My Requests</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate('MessagesTab', { screen: 'Messages' })}
            style={[styles.quickActionBtn, { backgroundColor: theme.colors.lime + '25' }]}
          >
            <Text style={styles.quickActionIcon}>💬</Text>
            <Text style={[styles.quickActionText, { color: theme.colors.textPrimary }]}>Messages</Text>
          </TouchableOpacity>
        </View>

        {/* Your Next Trip */}
        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
            Your Next Trip
          </Text>
          <View style={[styles.emptyState, { backgroundColor: theme.colors.border }]}>
            <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
              No upcoming trips scheduled
            </Text>
          </View>
        </View>

        {/* Leaving Soon */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
              Leaving Soon
            </Text>
            <TouchableOpacity>
              <Text style={[styles.viewAll, { color: theme.colors.lime }]}>View all</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            data={LEAVING_SOON}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            contentContainerStyle={styles.ridesList}
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => Alert.alert(item.from, `→ ${item.to} - $${item.price}/seat`)}
                style={[styles.rideCard, { backgroundColor: theme.colors.surface }]}
              >
                <View style={[styles.rideColorBar, { backgroundColor: item.color }]}>
                  <Text style={styles.rideIcon}>{item.icon}</Text>
                </View>
                <View style={styles.rideInfo}>
                  <Text style={[styles.rideRoute, { color: theme.colors.textPrimary }]}>
                    {item.from}
                  </Text>
                  <Text style={[styles.rideArrow, { color: theme.colors.textSecondary }]}>↓</Text>
                  <Text style={[styles.rideRoute, { color: theme.colors.textPrimary }]}>
                    {item.to}
                  </Text>
                </View>
                <View style={styles.rideDetails}>
                  <Text style={[styles.rideTime, { color: theme.colors.textSecondary }]}>
                    {item.time}
                  </Text>
                  <View style={styles.rideRating}>
                    <Text style={styles.ratingStar}>⭐</Text>
                    <Text style={[styles.ratingValue, { color: theme.colors.textSecondary }]}>
                      {item.rating}
                    </Text>
                  </View>
                </View>
                <View style={[styles.priceTag, { backgroundColor: theme.colors.lime }]}>
                  <Text style={[styles.priceText, { color: '#1F1F1F' }]}>
                    ${item.price}
                  </Text>
                  <Text style={[styles.priceLabel, { color: '#1F1F1F' }]}>
                    /seat
                  </Text>
                </View>
              </TouchableOpacity>
            )}
          />
        </View>

        {/* Popular Routes */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
              Popular Routes
            </Text>
            <TouchableOpacity>
              <Text style={[styles.viewAll, { color: theme.colors.lime }]}>View all</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            data={POPULAR_ROUTES}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            contentContainerStyle={styles.routesList}
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => {
                  setFromCity(item.from);
                  setToCity(item.to);
                }}
                style={[styles.routeCard, { backgroundColor: item.color }]}
              >
                <View style={styles.routeOverlay} />
                <View style={styles.routeContent}>
                  <Text style={[styles.routeTag, { color: theme.colors.lime }]}>
                    {item.tag}
                  </Text>
                  <Text style={styles.routeFrom}>{item.from}</Text>
                  <Text style={styles.routeTo}>{item.to}</Text>
                  <View style={[styles.routePrice, { backgroundColor: theme.colors.lime }]}>
                    <Text style={[styles.routePriceText, { color: '#1F1F1F' }]}>
                      from ${item.price}
                    </Text>
                  </View>
                </View>
                <Text style={styles.routeArrow}>→</Text>
              </TouchableOpacity>
            )}
          />
        </View>

        {/* Earn Money Driving */}
        <TouchableOpacity
          onPress={() => Alert.alert('Become a Driver', 'Feature coming soon!')}
          style={[styles.earnCard, { backgroundColor: theme.colors.lime }]}
          activeOpacity={0.85}
        >
          <View>
            <Text style={[styles.earnTitle, { color: '#1F1F1F' }]}>
              🚗 Earn money driving
            </Text>
            <Text style={[styles.earnSubtitle, { color: '#1F1F1F' }]}>
              Share your ride, split the cost
            </Text>
          </View>
          <Text style={styles.earnArrow}>›</Text>
        </TouchableOpacity>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Calendar Modal */}
      <Modal
        visible={showDatePicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDatePicker(false)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: 'rgba(0, 0, 0, 0.5)' }]}>
          <View style={styles.modalContent}>
            <MonthlyCalendar
              onDateSelect={handleCalendarDateSelect}
              selectedDate={datePickerDate}
              minimumDate={new Date()}
            />
            <TouchableOpacity
              onPress={() => setShowDatePicker(false)}
              style={[styles.modalCloseButton, { backgroundColor: theme.colors.lime }]}
            >
              <Text style={[styles.modalCloseButtonText, { color: '#1F1F1F' }]}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  logoSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoBadge: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoIcon: {
    fontSize: 28,
  },
  logoImage: {
    height: 48,
    width: 280,
  },
  roundLogoImage: {
    height: 48,
    width: 48,
    borderRadius: 24,
  },
  appName: {
    fontSize: 18,
    fontWeight: '700',
  },
  appTagline: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  notificationBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationIcon: {
    fontSize: 20,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  greetingSection: {
    paddingHorizontal: 20,
    marginVertical: 16,
  },
  greeting: {
    fontSize: 20,
    fontWeight: '700',
  },
  greetingName: {
    fontSize: 14,
    marginTop: 6,
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 16,
    marginBottom: 20,
  },
  statItem: {
    fontSize: 13,
    fontWeight: '500',
  },
  searchCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  locationSection: {
    marginBottom: 16,
  },
  locationLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  locationIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#1F1F1F',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(31, 31, 31, 0.15)',
    marginVertical: 12,
  },
  suggestionsDropdown: {
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    zIndex: 10,
  },
  suggestionItem: {
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  suggestionText: {
    fontSize: 14,
    fontWeight: '500',
  },
  dateSeatsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  dateSection: {
    flex: 1,
  },
  seatsSection: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  dateValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  seatsControl: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  seatButton: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  seatButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  seatsValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  findRidesBtn: {
    paddingVertical: 14,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  findRidesBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  postCard: {
    marginHorizontal: 20,
    marginBottom: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  postCardContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    flex: 1,
  },
  postIcon: {
    fontSize: 20,
    marginTop: 2,
  },
  postTextSection: {
    flex: 1,
  },
  postTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  postSubtitle: {
    fontSize: 12,
    fontWeight: '500',
  },
  postArrow: {
    fontSize: 18,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 24,
  },
  quickActionBtn: {
    width: '48%',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
    gap: 6,
  },
  quickActionIcon: {
    fontSize: 20,
  },
  quickActionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  sectionContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  viewAll: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyState: {
    paddingVertical: 24,
    borderRadius: 12,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
  },
  ridesList: {
    gap: 12,
  },
  rideCard: {
    width: 180,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  rideColorBar: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rideIcon: {
    fontSize: 24,
  },
  rideInfo: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  rideRoute: {
    fontSize: 12,
    fontWeight: '600',
  },
  rideArrow: {
    fontSize: 10,
    marginVertical: 2,
  },
  rideDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  rideTime: {
    fontSize: 11,
  },
  rideRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ratingStar: {
    fontSize: 12,
  },
  ratingValue: {
    fontSize: 11,
  },
  priceTag: {
    margin: 12,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  priceText: {
    fontSize: 13,
    fontWeight: '700',
  },
  priceLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
  routesList: {
    gap: 12,
  },
  routeCard: {
    width: 160,
    height: 120,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'flex-end',
    paddingBottom: 12,
    paddingHorizontal: 12,
  },
  routeOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  routeContent: {
    position: 'relative',
    zIndex: 1,
  },
  routeTag: {
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 6,
  },
  routeFrom: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFF',
  },
  routeTo: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFF',
  },
  routePrice: {
    marginTop: 6,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  routePriceText: {
    fontSize: 11,
    fontWeight: '700',
  },
  routeArrow: {
    position: 'absolute',
    top: 12,
    right: 12,
    fontSize: 18,
    color: '#FFF',
    fontWeight: '700',
    zIndex: 2,
  },
  earnCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  earnTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  earnSubtitle: {
    fontSize: 12,
    fontWeight: '500',
  },
  earnArrow: {
    fontSize: 18,
  },
  bottomSpacer: {
    height: 20,
  },
  datePickerButtonContainer: {
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
  },
  datePickerButton: {
    paddingVertical: 14,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  datePickerButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
