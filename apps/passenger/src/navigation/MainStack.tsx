import React from 'react';
import {
  createNativeStackNavigator,
} from '@react-navigation/native-stack';
import { View, Text, StyleSheet } from 'react-native';
import { MainStackParamList } from './types';
import { MainTabs } from './MainTabs';
import { useTheme } from '@/theme/ThemeProvider';
import { DocumentUploadScreen } from '@/screens/booking/DocumentUploadScreen';
import { DocumentVerificationScreen } from '@/screens/booking/DocumentVerificationScreen';
import { PaymentScreen } from '@/screens/booking/PaymentScreen';
import { BookingConfirmationScreen } from '@/screens/booking/BookingConfirmationScreen';
import { LiveTrackingScreen } from '@/screens/trips/LiveTrackingScreen';
import { NotificationsScreen } from '@/screens/notifications/NotificationsScreen';
import { RideSchedulingScreen } from '@/screens/booking/RideSchedulingScreen';
import { DriverProfileScreen } from '@/screens/driver/DriverProfileScreen';

const Stack = createNativeStackNavigator<MainStackParamList>();

const PlaceholderScreen = ({ name }: { name: string }) => {
  const theme = useTheme();
  return (
    <View style={[
      styles.container,
      { backgroundColor: theme.colors.background },
    ]}>
      <Text style={[
        styles.text,
        { color: theme.colors.textPrimary },
      ]}>
        {name} Screen (Placeholder)
      </Text>
    </View>
  );
};

// Screen components
const RideDetailScreen = () => <PlaceholderScreen name="RideDetail" />;
const BookingFlowScreen = () => <PlaceholderScreen name="BookingFlow" />;
const ChatScreen = () => <PlaceholderScreen name="Chat" />;

export function MainStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen
        name="MainTabs"
        component={MainTabs}
      />
      <Stack.Group screenOptions={{ presentation: 'modal' }}>
        <Stack.Screen
          name="RideDetail"
          component={RideDetailScreen}
        />
        <Stack.Screen
          name="BookingFlow"
          component={BookingFlowScreen}
        />
        <Stack.Screen
          name="Tracking"
          component={LiveTrackingScreen}
        />
        <Stack.Screen
          name="LiveTracking"
          component={LiveTrackingScreen}
        />
        <Stack.Screen
          name="Chat"
          component={ChatScreen}
        />
        <Stack.Screen
          name="Notifications"
          component={NotificationsScreen}
        />
        <Stack.Screen
          name="DocumentUpload"
          component={DocumentUploadScreen}
        />
        <Stack.Screen
          name="DocumentVerification"
          component={DocumentVerificationScreen}
        />
        <Stack.Screen
          name="Payment"
          component={PaymentScreen}
        />
        <Stack.Screen
          name="BookingConfirmation"
          component={BookingConfirmationScreen}
        />
        <Stack.Screen
          name="RideScheduling"
          component={RideSchedulingScreen}
        />
        <Stack.Screen
          name="DriverProfile"
          component={DriverProfileScreen}
        />
      </Stack.Group>
    </Stack.Navigator>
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
