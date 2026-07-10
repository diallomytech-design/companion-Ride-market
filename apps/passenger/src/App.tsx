import React, { useEffect } from 'react';
import { Linking } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as SecureStore from 'expo-secure-store';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { StripeProvider, useStripe } from '@stripe/stripe-react-native';
import { configureAuthStorage } from '@companion/shared';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { useSessionStore } from '@/store/session.store';
import { RootNavigator } from '@/navigation/RootNavigator';
import { usePushNotificationRegistration } from '@/hooks/usePushNotificationRegistration';
import { initI18n } from '@/i18n';

const STRIPE_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || '';

// Security audit findings MOB-01/MOB-02: must run before any other code
// touches the shared `supabase` client, so the Supabase SDK persists and
// auto-refreshes its own session via SecureStore instead of relying only on
// this app's hand-rolled token storage below.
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

// PaymentConfirmationScreen's initPaymentSheet() is given returnURL:
// 'companion://stripe-redirect' for payment methods that leave the app
// (3D Secure challenges, bank redirects) - without forwarding the OS's
// incoming URL back into the Stripe SDK here, the app has no way to resume
// after that redirect, so presentPaymentSheet()'s promise never resolves
// and the pay button spins forever. Must be a descendant of StripeProvider
// (useStripe() throws outside its context), so this can't live in App()
// itself - rendered as a headless sibling of NavigationContainer instead.
function StripeReturnUrlHandler() {
  const { handleURLCallback } = useStripe();

  useEffect(() => {
    const handleDeepLink = async (url: string | null) => {
      if (url) {
        await handleURLCallback(url);
      }
    };

    Linking.getInitialURL().then(handleDeepLink);
    const subscription = Linking.addEventListener('url', (event) => handleDeepLink(event.url));
    return () => subscription.remove();
  }, [handleURLCallback]);

  return null;
}

export default function App() {
  const restoreSession = useSessionStore((s) => s.restoreSession);
  const userId = useSessionStore((s) => s.userId);

  usePushNotificationRegistration(userId);

  useEffect(() => {
    // DIAGNOSTIC: isolate whether fetch itself works at all in this environment
    console.error('[NETTEST] starting raw fetch test');
    const g: any = global;
    console.error('[NETTEST] fetch type=', typeof g.fetch, 'Headers type=', typeof g.Headers);
    Promise.race([
      g.fetch('https://lqzvjqrbvgyjhwvqupfx.supabase.co/auth/v1/health', { method: 'GET' })
        .then((r: any) => console.error('[NETTEST] fetch resolved status=', r && r.status))
        .catch((e: any) => console.error('[NETTEST] fetch rejected:', e && e.message)),
      new Promise((resolve) => setTimeout(() => { console.error('[NETTEST] TIMED OUT after 8s'); resolve(null); }, 8000)),
    ]);

    const restore = async () => {
      try {
        console.error('[NETTEST] calling restoreSession()');
        await Promise.all([restoreSession(), initI18n()]);
        console.error('[NETTEST] restoreSession() completed');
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
        <StripeProvider publishableKey={STRIPE_PUBLISHABLE_KEY}>
          <StripeReturnUrlHandler />
          <QueryClientProvider client={queryClient}>
            <NavigationContainer>
              <StatusBar style="light" />
              <RootNavigator />
            </NavigationContainer>
          </QueryClientProvider>
        </StripeProvider>
      </SafeAreaProvider>
    </ThemeProvider>
  );
}
