import React from 'react';
import {
  createNativeStackNavigator,
} from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { MainTabParamList, HomeStackParamList, SearchStackParamList, TripsStackParamList, MessagesStackParamList, ProfileStackParamList } from './types';
import { useTheme } from '@/theme/ThemeProvider';
import { HomeScreen } from '@/screens/home/HomeScreen';
import { SearchScreen } from '@/screens/search/SearchScreen';
import { SearchResultsScreenEnhanced } from '@/screens/search/SearchResultsScreenEnhanced';
import { RequestRideScreen } from '@/screens/search/RequestRideScreen';
import { PaymentConfirmationScreen } from '@/screens/booking/PaymentConfirmationScreen';
import { TripsScreen } from '@/screens/trips/TripsScreen';
import { TripDetailPassengerScreen } from '@/screens/trips/TripDetailPassengerScreen';
import { ProfileScreen } from '@/screens/profile/ProfileScreen';
import { ProfileEditScreen } from '@/screens/profile/ProfileEditScreen';
import { SettingsScreen } from '@/screens/profile/SettingsScreen';
import { PaymentMethodsScreen } from '@/screens/profile/PaymentMethodsScreen';
import { PaymentHistoryScreen } from '@/screens/profile/PaymentHistoryScreen';
import { EmergencyContactsScreen } from '@/screens/profile/EmergencyContactsScreen';
import { MessagesScreen } from '@/screens/messages/MessagesScreen';
import { ConversationScreen } from '@/screens/messages/ConversationScreen';
import { WalletScreen } from '@/screens/wallet/WalletScreen';
import { SavedPlacesScreen } from '@/screens/profile/SavedPlacesScreen';
import { PromoCodesScreen } from '@/screens/profile/PromoCodesScreen';
import { EmergencySosScreen } from '@/screens/safety/EmergencySosScreen';
import { AudioRecordingInfoScreen } from '@/screens/safety/AudioRecordingInfoScreen';
import { ReferralScreen } from '@/screens/profile/ReferralScreen';
import { TripAnalyticsScreen } from '@/screens/profile/TripAnalyticsScreen';
import { RideReceiptScreen } from '@/screens/trips/RideReceiptScreen';
import { RatingScreen } from '@/screens/trips/RatingScreen';
import { RidePreferencesScreen } from '@/screens/preferences/RidePreferencesScreen';

const Tab = createBottomTabNavigator<MainTabParamList>();
const HomeStack = createNativeStackNavigator<HomeStackParamList>();
const SearchStack = createNativeStackNavigator<SearchStackParamList>();
const TripsStack = createNativeStackNavigator<TripsStackParamList>();
const MessagesStack = createNativeStackNavigator<MessagesStackParamList>();
const ProfileStack = createNativeStackNavigator<ProfileStackParamList>();

const PlaceholderScreen = ({ name }: { name: string }) => {
  const theme = useTheme();
  return (
    <View style={[
      styles.container,
      { backgroundColor: theme.colors.surface },
    ]}>
      <Text style={[
        styles.text,
        { color: theme.colors.textPrimary },
      ]}>
        {name} Tab
      </Text>
    </View>
  );
};

// Screen components
const TripDetailScreen = () => <PlaceholderScreen name="TripDetail" />;

function HomeTabStack() {
  return (
    <HomeStack.Navigator screenOptions={{ headerShown: false }}>
      <HomeStack.Screen
        name="Home"
        component={HomeScreen}
      />
    </HomeStack.Navigator>
  );
}

function SearchTabStack() {
  return (
    <SearchStack.Navigator screenOptions={{ headerShown: false }}>
      <SearchStack.Screen
        name="Search"
        component={SearchScreen}
      />
      <SearchStack.Screen
        name="SearchResults"
        component={SearchResultsScreenEnhanced}
      />
      <SearchStack.Screen
        name="PaymentConfirmation"
        component={PaymentConfirmationScreen}
      />
      <SearchStack.Screen
        name="RequestRide"
        component={RequestRideScreen}
      />
    </SearchStack.Navigator>
  );
}

function TripsTabStack() {
  return (
    <TripsStack.Navigator screenOptions={{ headerShown: false }}>
      <TripsStack.Screen
        name="Trips"
        component={TripsScreen}
      />
      <TripsStack.Screen
        name="TripDetail"
        component={TripDetailScreen}
      />
      <TripsStack.Screen
        name="TripDetailPassenger"
        component={TripDetailPassengerScreen}
      />
      <TripsStack.Screen
        name="RideReceipt"
        component={RideReceiptScreen}
      />
      <TripsStack.Screen
        name="RatingScreen"
        component={RatingScreen}
      />
    </TripsStack.Navigator>
  );
}

function MessagesTabStack() {
  return (
    <MessagesStack.Navigator screenOptions={{ headerShown: false }}>
      <MessagesStack.Screen
        name="Messages"
        component={MessagesScreen}
      />
      <MessagesStack.Screen
        name="Conversation"
        component={ConversationScreen}
      />
    </MessagesStack.Navigator>
  );
}

function ProfileTabStack() {
  return (
    <ProfileStack.Navigator
      screenOptions={{ headerShown: false }}
      initialRouteName="Profile"
    >
      <ProfileStack.Screen
        name="Profile"
        component={ProfileScreen}
      />
      <ProfileStack.Screen
        name="ProfileEdit"
        component={ProfileEditScreen}
      />
      <ProfileStack.Screen
        name="Settings"
        component={SettingsScreen}
      />
      <ProfileStack.Screen
        name="PaymentMethods"
        component={PaymentMethodsScreen}
      />
      <ProfileStack.Screen
        name="PaymentHistory"
        component={PaymentHistoryScreen}
      />
      <ProfileStack.Screen
        name="EmergencyContacts"
        component={EmergencyContactsScreen}
      />
      <ProfileStack.Screen
        name="Wallet"
        component={WalletScreen}
      />
      <ProfileStack.Screen
        name="SavedPlaces"
        component={SavedPlacesScreen}
      />
      <ProfileStack.Screen
        name="PromoCodes"
        component={PromoCodesScreen}
      />
      <ProfileStack.Screen
        name="Safety"
        component={EmergencySosScreen}
      />
      <ProfileStack.Screen
        name="AudioRecordingInfo"
        component={AudioRecordingInfoScreen}
      />
      <ProfileStack.Screen
        name="Referral"
        component={ReferralScreen}
      />
      <ProfileStack.Screen
        name="TripAnalytics"
        component={TripAnalyticsScreen}
      />
      <ProfileStack.Screen
        name="RidePreferences"
        component={RidePreferencesScreen}
      />
    </ProfileStack.Navigator>
  );
}

export function MainTabs() {
  const theme = useTheme();
  const { t } = useTranslation('navigation');

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          borderTopWidth: 1,
          paddingBottom: 8,
          paddingTop: 8,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 4,
        },
        tabBarActiveTintColor: theme.colors.lime,
        tabBarInactiveTintColor: theme.colors.textSecondary,
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeTabStack}
        options={{
          title: t('tabs.home'),
          tabBarLabel: t('tabs.home'),
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>🏠</Text>,
        }}
      />
      <Tab.Screen
        name="SearchTab"
        component={SearchTabStack}
        options={{
          title: t('tabs.search'),
          tabBarLabel: t('tabs.search'),
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>🔍</Text>,
        }}
      />
      <Tab.Screen
        name="TripsTab"
        component={TripsTabStack}
        options={{
          title: t('tabs.trips'),
          tabBarLabel: t('tabs.trips'),
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>🚗</Text>,
        }}
      />
      <Tab.Screen
        name="MessagesTab"
        component={MessagesTabStack}
        options={{
          title: t('tabs.messages'),
          tabBarLabel: t('tabs.messages'),
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>💬</Text>,
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileTabStack}
        options={{
          title: t('tabs.profile'),
          tabBarLabel: t('tabs.profile'),
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>👤</Text>,
        }}
        listeners={({ navigation }) => ({
          tabPress: (e) => {
            e.preventDefault();
            navigation.navigate('ProfileTab', {
              screen: 'Profile',
            });
          },
        })}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontSize: 16,
    fontWeight: '600',
  },
});
