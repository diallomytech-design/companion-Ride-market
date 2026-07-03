import React from 'react';
import {
  createNativeStackNavigator,
} from '@react-navigation/native-stack';
import { useSessionStore } from '@/store/session.store';
import { AuthStack } from './AuthStack';
import { MainStack } from './MainStack';
import { OnboardingScreen } from '@/screens/onboarding/OnboardingScreen';
import { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const isAuthenticated = useSessionStore((s) => s.isAuthenticated());
  const hasCompletedOnboarding = useSessionStore((s) => s.hasCompletedOnboarding);
  const isRestoring = useSessionStore((s) => s.isRestoring);

  if (isRestoring) {
    return null; // App.tsx handles splash screen timing
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      {isAuthenticated ? (
        hasCompletedOnboarding ? (
          <Stack.Screen name="Main" component={MainStack} />
        ) : (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        )
      ) : (
        <Stack.Screen name="Auth" component={AuthStack} />
      )}
    </Stack.Navigator>
  );
}
