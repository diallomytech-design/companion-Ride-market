import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as WebBrowser from 'expo-web-browser';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../theme/ThemeProvider';
import { getPayoutStatus, startPayoutOnboarding, requestPayout, type PayoutStatusResponse } from '@companion/shared';
import { translateErrorMessage } from '../../../i18n';

function formatCurrency(value: number, locale: string) {
  return `$${value.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function CashoutScreen() {
  const theme = useTheme();
  const { t, i18n } = useTranslation('earnings');
  const [isLoading, setIsLoading] = useState(true);
  const [status, setStatus] = useState<PayoutStatusResponse | null>(null);
  const [isWorking, setIsWorking] = useState(false);

  const loadStatus = useCallback(async () => {
    const response = await getPayoutStatus();
    if (response.data) setStatus(response.data);
    setIsLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadStatus();
    }, [loadStatus])
  );

  const handleSetUpPayouts = async () => {
    setIsWorking(true);
    try {
      const response = await startPayoutOnboarding();
      if (response.error) throw response.error;
      // Plain in-app browser, not an auth session — Stripe's return_url is a
      // real https page (payout-return-page), not a custom app scheme, since
      // Stripe's API rejects non-http(s) return URLs. The driver taps "Done"
      // to close it; we just re-check real status afterward either way.
      await WebBrowser.openBrowserAsync(response.data!.url);
      await loadStatus();
    } catch (err: any) {
      Alert.alert(t('cashout.alerts.errorTitle'), err?.message ? translateErrorMessage(err.message) : t('cashout.alerts.setupErrorFallback'));
    } finally {
      setIsWorking(false);
    }
  };

  const handleCashOut = async () => {
    setIsWorking(true);
    try {
      const response = await requestPayout();
      if (response.error) throw response.error;
      Alert.alert(t('cashout.alerts.successTitle'), t('cashout.alerts.successMessage'));
      await loadStatus();
    } catch (err: any) {
      Alert.alert(t('cashout.alerts.cashoutFailedTitle'), err?.message ? translateErrorMessage(err.message) : t('cashout.alerts.cashoutErrorFallback'));
    } finally {
      setIsWorking(false);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.lime} />
      </View>
    );
  }

  const availableBalance = status?.availableBalance ?? 0;
  const payoutsEnabled = status?.payoutsEnabled ?? false;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.content}>
        <View style={[styles.heroCard, { backgroundColor: theme.colors.lime + '15' }]}>
          <Text style={[styles.heroLabel, { color: theme.colors.textSecondary }]}>{t('cashout.availableToCashOut')}</Text>
          <Text style={[styles.heroValue, { color: theme.colors.lime }]}>{formatCurrency(availableBalance, i18n.language)}</Text>
        </View>

        {!payoutsEnabled ? (
          <>
            <Text style={[styles.helperText, { color: theme.colors.textSecondary }]}>
              {t('cashout.setupHelperText')}
            </Text>
            <TouchableOpacity
              style={[styles.button, { backgroundColor: theme.colors.lime, opacity: isWorking ? 0.6 : 1 }]}
              onPress={handleSetUpPayouts}
              disabled={isWorking}
            >
              {isWorking ? (
                <ActivityIndicator color="#1F1F1F" />
              ) : (
                <Text style={[styles.buttonText, { color: '#1F1F1F' }]}>{t('cashout.setUpPayouts')}</Text>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity
            style={[
              styles.button,
              {
                backgroundColor: theme.colors.lime,
                opacity: isWorking || availableBalance <= 0 ? 0.5 : 1,
              },
            ]}
            onPress={handleCashOut}
            disabled={isWorking || availableBalance <= 0}
          >
            {isWorking ? (
              <ActivityIndicator color="#1F1F1F" />
            ) : (
              <Text style={[styles.buttonText, { color: '#1F1F1F' }]}>
                {availableBalance > 0 ? t('cashout.cashOutAmount', { amount: formatCurrency(availableBalance, i18n.language) }) : t('cashout.noBalanceAvailable')}
              </Text>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  heroCard: {
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  heroLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  heroValue: {
    fontSize: 36,
    fontWeight: '700',
    marginTop: 8,
  },
  helperText: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 16,
    textAlign: 'center',
  },
  button: {
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
