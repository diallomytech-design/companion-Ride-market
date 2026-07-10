import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeProvider';
import { HomeScreen } from '../screens/main/HomeScreen';
import { PostRideScreen } from '../screens/main/PostRideScreen';
import { MyRidesScreen } from '../screens/main/MyRidesScreen';
import { IncomingOffersScreen } from '../screens/main/IncomingOffersScreen';
import { TripsScreen } from '../screens/main/TripsScreen';
import { ConversationsScreen } from '../screens/main/ConversationsScreen';
import { ProfileScreen } from '../screens/main/ProfileScreen';

const Tab = createBottomTabNavigator();

const TabIcon = ({ icon, label, focused, color }: any) => (
  <Text style={{ fontSize: 20, color }}>{icon}</Text>
);

export function MainTabs() {
  const theme = useTheme();
  const { t } = useTranslation('navigation');

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.lime,
        tabBarInactiveTintColor: theme.colors.textSecondary,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          borderTopWidth: 1,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 4,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          title: t('tabs.home'),
          tabBarIcon: ({ color }) => <TabIcon icon="🏠" color={color} />,
        }}
      />
      <Tab.Screen
        name="PostRide"
        component={PostRideScreen}
        options={{
          title: t('tabs.post'),
          tabBarIcon: ({ color }) => <TabIcon icon="➕" color={color} />,
        }}
      />
      <Tab.Screen
        name="MyRides"
        component={MyRidesScreen}
        options={{
          title: t('tabs.myRides'),
          tabBarIcon: ({ color }) => <TabIcon icon="🚗" color={color} />,
        }}
      />
      <Tab.Screen
        name="IncomingOffers"
        component={IncomingOffersScreen}
        options={{
          title: t('tabs.offers'),
          tabBarIcon: ({ color }) => <TabIcon icon="📬" color={color} />,
        }}
      />
      <Tab.Screen
        name="Trips"
        component={TripsScreen}
        options={{
          title: t('tabs.trips'),
          tabBarIcon: ({ color }) => <TabIcon icon="📋" color={color} />,
        }}
      />
      <Tab.Screen
        name="Messages"
        component={ConversationsScreen}
        options={{
          title: t('tabs.messages'),
          tabBarIcon: ({ color }) => <TabIcon icon="💬" color={color} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: t('tabs.profile'),
          tabBarIcon: ({ color }) => <TabIcon icon="👤" color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}
