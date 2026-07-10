import React from 'react';
import { View, Text, StyleSheet, Switch, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import * as LocalAuthentication from 'expo-local-authentication';
import { useTheme } from '../../theme/ThemeProvider';
import { useSessionStore } from '../../store/session.store';

export function SettingsScreen() {
  const theme = useTheme();
  const { t } = useTranslation('settings');
  const appLockEnabled = useSessionStore((s) => s.appLockEnabled);
  const setAppLockEnabled = useSessionStore((s) => s.setAppLockEnabled);

  const handleToggleAppLock = async (nextValue: boolean) => {
    if (nextValue) {
      const [hasHardware, isEnrolled] = await Promise.all([
        LocalAuthentication.hasHardwareAsync(),
        LocalAuthentication.isEnrolledAsync(),
      ]);
      if (!hasHardware || !isEnrolled) {
        Alert.alert(t('alerts.noBiometricsTitle'), t('alerts.noBiometricsMessage'));
        return;
      }
    }
    await setAppLockEnabled(nextValue);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text style={[styles.sectionHeader, { color: theme.colors.textSecondary }]}>
        {t('sections.privacySecurity')}
      </Text>
      <View
        style={[styles.settingRow, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
      >
        <View style={{ flex: 1 }}>
          <Text style={[styles.settingLabel, { color: theme.colors.textPrimary }]}>
            {t('toggles.biometric.label')}
          </Text>
          <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
            {t('toggles.biometric.desc')}
          </Text>
        </View>
        <Switch
          value={appLockEnabled}
          onValueChange={handleToggleAppLock}
          trackColor={{ false: theme.colors.border, true: theme.colors.lime }}
          thumbColor={appLockEnabled ? '#1F1F1F' : theme.colors.textHint}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 20,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    paddingHorizontal: 24,
    marginBottom: 8,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 24,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
  },
  settingLabel: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  settingDescription: {
    fontSize: 12,
  },
});
