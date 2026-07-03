import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { useSessionStore } from '@/store/session.store';
import { RootNavigator } from '@/navigation/RootNavigator';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

export default function App() {
  const restoreSession = useSessionStore((s) => s.restoreSession);

  useEffect(() => {
    const restore = async () => {
      try {
        await restoreSession();
      } catch (error) {
        console.error('Failed to restore session:', error);
      } finally {
        // Keep splash screen visible for 2 seconds to show branding
        await new Promise(resolve => setTimeout(resolve, 2000));
        await SplashScreen.hideAsync();
      }
    };

    restore();
  }, [restoreSession]);

  return (
    <ThemeProvider>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <NavigationContainer>
            <StatusBar style="light" />
            <RootNavigator />
          </NavigationContainer>
        </QueryClientProvider>
      </SafeAreaProvider>
    </ThemeProvider>
  );
}
