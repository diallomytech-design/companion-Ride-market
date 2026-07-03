import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSessionStore } from '../store/session.store';
import { AuthStack } from './AuthStack';
import { MainStack } from './MainStack';

const Stack = createNativeStackNavigator();

export function RootNavigator() {
  const isAuthenticated = useSessionStore((s) => s.isAuthenticated());
  const hasCompletedOnboarding = useSessionStore((s) => s.hasCompletedOnboarding);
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
      {isAuthenticated ? (
        hasCompletedOnboarding ? (
          <Stack.Screen name="Main" component={MainStack} />
        ) : (
          <Stack.Screen name="Onboarding" component={MainStack} />
        )
      ) : (
        <Stack.Screen name="Auth" component={AuthStack} />
      )}
    </Stack.Navigator>
  );
}
