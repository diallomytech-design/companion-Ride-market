import React, { useEffect, useState } from 'react';
import {
  createNativeStackNavigator,
} from '@react-navigation/native-stack';
import { View, Text, StyleSheet } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { AuthStackParamList } from './types';
import { useTheme } from '@/theme/ThemeProvider';
import { WelcomeScreen } from '@/screens/auth/WelcomeScreen';
import { SignUpScreen } from '@/screens/auth/SignUpScreen';
import { SignInScreen } from '@/screens/auth/SignInScreen';
import { ProfilePhotoScreen } from '@/screens/auth/ProfilePhotoScreen';

const Stack = createNativeStackNavigator<AuthStackParamList>();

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

// Placeholder screen components
const PhoneEntryScreen = () => <PlaceholderScreen name="PhoneEntry" />;
const OtpVerifyScreen = () => <PlaceholderScreen name="OtpVerify" />;

export function AuthStack() {
  const [isReturningUser, setIsReturningUser] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkIfReturningUser = async () => {
      try {
        // Check if user has any stored data (email or user ID)
        const email = await SecureStore.getItemAsync('companion_email');
        const userId = await SecureStore.getItemAsync('companion_userId');
        setIsReturningUser(!!(email || userId));
      } catch (error) {
        console.error('Error checking returning user:', error);
      } finally {
        setIsLoading(false);
      }
    };

    checkIfReturningUser();
  }, []);

  if (isLoading) {
    return null; // Or a splash screen
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
      initialRouteName={isReturningUser ? 'SignIn' : 'Welcome'}
    >
      <Stack.Screen
        name="Welcome"
        component={WelcomeScreen}
      />
      <Stack.Screen
        name="PhoneEntry"
        component={PhoneEntryScreen}
      />
      <Stack.Screen
        name="OtpVerify"
        component={OtpVerifyScreen}
      />
      <Stack.Screen
        name="SignUp"
        component={SignUpScreen}
      />
      <Stack.Screen
        name="SignIn"
        component={SignInScreen}
      />
      <Stack.Screen
        name="ProfilePhoto"
        component={ProfilePhotoScreen}
      />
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
