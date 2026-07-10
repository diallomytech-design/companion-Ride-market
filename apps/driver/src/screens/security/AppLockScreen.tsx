import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as LocalAuthentication from 'expo-local-authentication';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme/ThemeProvider';
import { useSessionStore } from '../../store/session.store';

// Rendered by RootNavigator instead of the app while isLocked is true - the
// only place LocalAuthentication.authenticateAsync() is ever called, so
// there's no risk of two competing prompts firing at once.
export function AppLockScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation('appLock');
  const unlock = useSessionStore((s) => s.unlock);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [failed, setFailed] = useState(false);

  const authenticate = async () => {
    setIsAuthenticating(true);
    setFailed(false);
    try {
      const result = await LocalAuthentication.authenticateAsync({
        disableDeviceFallback: false,
        cancelLabel: t('cancelLabel'),
      });
      if (result.success) {
        unlock();
      } else {
        setFailed(true);
      }
    } catch (error) {
      console.error('App lock authentication failed:', error);
      setFailed(true);
    } finally {
      setIsAuthenticating(false);
    }
  };

  useEffect(() => {
    authenticate();
    // Only auto-prompt once on mount - retries are the user's explicit choice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background, paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <Text style={styles.icon}>🔒</Text>
      <Text style={[styles.title, { color: theme.colors.textPrimary }]}>{t('title')}</Text>
      <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
        {failed ? t('failedSubtitle') : t('subtitle')}
      </Text>
      <TouchableOpacity
        style={[styles.button, { backgroundColor: theme.colors.lime, opacity: isAuthenticating ? 0.6 : 1 }]}
        onPress={authenticate}
        disabled={isAuthenticating}
      >
        <Text style={[styles.buttonText, { color: '#1F1F1F' }]}>
          {isAuthenticating ? t('unlocking') : t('unlockButton')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  icon: {
    fontSize: 56,
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 32,
  },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 48,
    borderRadius: 12,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
