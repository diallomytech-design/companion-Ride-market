import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeProvider';
import { MainTabs } from './MainTabs';
import { EditProfileScreen } from '../screens/main/profile/EditProfileScreen';
import { MyDocumentsScreen } from '../screens/main/profile/MyDocumentsScreen';
import { EarningsScreen } from '../screens/main/profile/EarningsScreen';
import { CashoutScreen } from '../screens/main/profile/CashoutScreen';
import { PerformanceScreen } from '../screens/main/profile/PerformanceScreen';
import { SettingsScreen } from '../screens/main/SettingsScreen';
import { RideDetailScreen } from '../screens/main/RideDetailScreen';
import { ChatScreen } from '../screens/main/ChatScreen';
import { RatePassengerScreen } from '../screens/main/RatePassengerScreen';

const Stack = createNativeStackNavigator();

export function MainStack() {
  const theme = useTheme();
  const { t } = useTranslation('navigation');

  const subScreenOptions = {
    headerShown: true,
    headerStyle: { backgroundColor: theme.colors.background },
    headerTintColor: theme.colors.textPrimary,
    headerShadowVisible: false,
    headerTitleStyle: { fontWeight: '700' as const },
  };

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="Tabs" component={MainTabs} />
      <Stack.Screen
        name="EditProfile"
        component={EditProfileScreen}
        options={{ ...subScreenOptions, title: t('titles.editProfile') }}
      />
      <Stack.Screen
        name="MyDocuments"
        component={MyDocumentsScreen}
        options={{ ...subScreenOptions, title: t('titles.myDocuments') }}
      />
      <Stack.Screen
        name="Earnings"
        component={EarningsScreen}
        options={{ ...subScreenOptions, title: t('titles.earnings') }}
      />
      <Stack.Screen
        name="Performance"
        component={PerformanceScreen}
        options={{ ...subScreenOptions, title: t('titles.performance') }}
      />
      <Stack.Screen
        name="Cashout"
        component={CashoutScreen}
        options={{ ...subScreenOptions, title: t('titles.cashOut') }}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ ...subScreenOptions, title: t('titles.settings') }}
      />
      <Stack.Screen
        name="RideDetail"
        component={RideDetailScreen}
        options={{ ...subScreenOptions, title: t('titles.rideDetails') }}
      />
      <Stack.Screen
        name="Chat"
        component={ChatScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="RatePassengerScreen"
        component={RatePassengerScreen}
        options={{ ...subScreenOptions, title: t('titles.ratePassenger') }}
      />
    </Stack.Navigator>
  );
}
