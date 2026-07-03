import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSessionStore } from '../store/session.store';
import { AuthStack } from './AuthStack';
import { OnboardingStack } from './OnboardingStack';
import { VerificationGateStack } from './VerificationGateStack';
import { MainStack } from './MainStack';

const Stack = createNativeStackNavigator();

export function RootNavigator() {
  const isAuthenticated = useSessionStore((s) => s.isAuthenticated());
  const driverId = useSessionStore((s) => s.driverId);
  const verificationStatus = useSessionStore((s) => s.verificationStatus);
  const isRestoring = useSessionStore((s) => s.isRestoring);

  if (isRestoring) {
    return null;
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      {!isAuthenticated ? (
        // User not logged in
        <Stack.Screen name="Auth" component={AuthStack} />
      ) : !driverId ? (
        // Logged in but no driver profile yet (onboarding)
        <Stack.Screen name="Onboarding" component={OnboardingStack} />
      ) : verificationStatus !== 'verified' ? (
        // Driver profile exists but not verified (verification gate)
        <Stack.Screen name="VerificationGate" component={VerificationGateStack} />
      ) : (
        // Fully verified driver
        <Stack.Screen name="Main" component={MainStack} />
      )}
    </Stack.Navigator>
  );
}
