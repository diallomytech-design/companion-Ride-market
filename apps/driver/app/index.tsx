import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import * as SplashScreen from 'expo-splash-screen';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import { useSessionStore } from '../src/store/session.store';
import { RootNavigator } from '../src/navigation/RootNavigator';

SplashScreen.preventAutoHideAsync();

export default function App() {
  const restoreSession = useSessionStore((s) => s.restoreSession);
  const isRestoring = useSessionStore((s) => s.isRestoring);

  useEffect(() => {
    (async () => {
      try {
        await restoreSession();
      } catch (error) {
        console.error('Failed to restore session:', error);
      } finally {
        await SplashScreen.hideAsync();
      }
    })();
  }, [restoreSession]);

  if (isRestoring) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <NavigationContainer>
          <RootNavigator />
        </NavigationContainer>
        <StatusBar />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
