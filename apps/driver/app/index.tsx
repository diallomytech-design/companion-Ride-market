import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import * as SplashScreen from 'expo-splash-screen';
import * as SecureStore from 'expo-secure-store';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { configureAuthStorage } from '@companion/shared';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import { useSessionStore } from '../src/store/session.store';
import { RootNavigator } from '../src/navigation/RootNavigator';
import { usePushNotificationRegistration } from '../src/hooks/usePushNotificationRegistration';
import { initI18n } from '../src/i18n';

// Security audit findings MOB-01/MOB-02: must run before any other code
// touches the shared `supabase` client (module-scope, before the App
// component), so the Supabase SDK persists and auto-refreshes its own
// session via SecureStore instead of relying only on this app's hand-rolled
// token storage below.
configureAuthStorage({
  getItem: (key) => SecureStore.getItemAsync(key),
  setItem: (key, value) => SecureStore.setItemAsync(key, value),
  removeItem: (key) => SecureStore.deleteItemAsync(key),
});

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

export default function App() {
  const restoreSession = useSessionStore((s) => s.restoreSession);
  const isRestoring = useSessionStore((s) => s.isRestoring);
  const userId = useSessionStore((s) => s.userId);

  usePushNotificationRegistration(!isRestoring ? userId : null);

  useEffect(() => {
    (async () => {
      try {
        await Promise.all([restoreSession(), initI18n()]);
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
        <QueryClientProvider client={queryClient}>
          <NavigationContainer>
            <RootNavigator />
          </NavigationContainer>
          <StatusBar />
        </QueryClientProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
