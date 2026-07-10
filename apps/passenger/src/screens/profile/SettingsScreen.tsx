import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import * as LocalAuthentication from 'expo-local-authentication';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';
import { useSessionStore } from '@/store/session.store';
import { deleteAccount, supabase } from '@companion/shared';
import { LanguagePickerModal } from '@/components/LanguagePickerModal';

const LANGUAGE_NAMES: Record<string, string> = { en: 'English (US)', fr: 'Français', es: 'Español' };

export function SettingsScreen({ navigation }: any) {
  const theme = useTheme();
  const { t, i18n } = useTranslation('settings');
  const signOut = useSessionStore((s) => s.signOut);
  const email = useSessionStore((s) => s.email);
  const appLockEnabled = useSessionStore((s) => s.appLockEnabled);
  const setAppLockEnabled = useSessionStore((s) => s.setAppLockEnabled);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showReauthModal, setShowReauthModal] = useState(false);
  const [reauthPassword, setReauthPassword] = useState('');
  const [reauthError, setReauthError] = useState('');
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);

  // Security audit finding MOB-03: account deletion used to be a single
  // confirm-alert tap away with no re-authentication — a momentarily
  // unlocked, unattended phone was enough to permanently delete the account.
  // Re-verifies the current password via a real sign-in before deleting.
  const handleConfirmDelete = async () => {
    if (!email) {
      setReauthError(t('reauthModal.errors.cannotVerify'));
      return;
    }
    if (!reauthPassword) {
      setReauthError(t('reauthModal.errors.enterPassword'));
      return;
    }

    setIsDeleting(true);
    setReauthError('');

    const { error: reauthErr } = await supabase.auth.signInWithPassword({ email, password: reauthPassword });
    if (reauthErr) {
      setIsDeleting(false);
      setReauthError(t('reauthModal.errors.incorrectPassword'));
      return;
    }

    const { error } = await deleteAccount();
    if (error) {
      setIsDeleting(false);
      setReauthError((error as any)?.message || t('reauthModal.errors.deleteFailed'));
      return;
    }

    setShowReauthModal(false);
    await signOut();
  };

  const [settings, setSettings] = useState({
    pushNotifications: true,
    emailNotifications: false,
    smsNotifications: true,
    locationTracking: true,
    shareData: true,
    dataUsage: 'optimized',
  });

  const handleToggle = (key: keyof typeof settings) => {
    setSettings((prev) => ({
      ...prev,
      [key]: !prev[key] as any,
    }));
  };

  // Unlike the other (still-fake) toggles above, app lock is real: it's
  // persisted via the session store's SecureStore-backed setAppLockEnabled
  // and actually gates the app (see RootNavigator.tsx + useAppLockGate).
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

  const handleDataUsageChange = (value: string) => {
    setSettings((prev) => ({
      ...prev,
      dataUsage: value,
    }));
  };

  const renderToggleSetting = (
    key: keyof typeof settings,
    label: string,
    description: string,
    value: boolean,
    borderBottom = true
  ) => (
    <View
      style={[
        styles.settingRow,
        {
          backgroundColor: theme.colors.surface,
          borderBottomColor: theme.colors.border,
          borderBottomWidth: borderBottom ? 1 : 0,
        },
      ]}
    >
      <View style={{ flex: 1 }}>
        <Text style={[styles.settingLabel, { color: theme.colors.textPrimary }]}>
          {label}
        </Text>
        <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
          {description}
        </Text>
      </View>
      <Switch
        value={value}
        onValueChange={() => handleToggle(key)}
        trackColor={{ false: theme.colors.border, true: theme.colors.lime }}
        thumbColor={value ? '#1F1F1F' : theme.colors.textHint}
      />
    </View>
  );

  // Same visual row as renderToggleSetting, but for a value/handler passed
  // directly instead of a key into the (fake) settings object - used only
  // for app lock, the one real toggle on this screen.
  const renderStandaloneToggleSetting = (
    label: string,
    description: string,
    value: boolean,
    onValueChange: (next: boolean) => void,
    borderBottom = true
  ) => (
    <View
      style={[
        styles.settingRow,
        {
          backgroundColor: theme.colors.surface,
          borderBottomColor: theme.colors.border,
          borderBottomWidth: borderBottom ? 1 : 0,
        },
      ]}
    >
      <View style={{ flex: 1 }}>
        <Text style={[styles.settingLabel, { color: theme.colors.textPrimary }]}>
          {label}
        </Text>
        <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
          {description}
        </Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: theme.colors.border, true: theme.colors.lime }}
        thumbColor={value ? '#1F1F1F' : theme.colors.textHint}
      />
    </View>
  );

  const renderSectionHeader = (title: string) => (
    <Text style={[styles.sectionHeader, { color: theme.colors.textSecondary }]}>
      {title}
    </Text>
  );

  const renderMenuOption = (
    icon: string,
    label: string,
    value: string,
    onPress: () => void,
    borderBottom = true,
    isDanger = false
  ) => (
    <TouchableOpacity
      style={[
        styles.settingRow,
        {
          backgroundColor: theme.colors.surface,
          borderBottomColor: theme.colors.border,
          borderBottomWidth: borderBottom ? 1 : 0,
        },
      ]}
      onPress={onPress}
    >
      <View style={{ flex: 1 }}>
        <Text
          style={[
            styles.settingLabel,
            { color: isDanger ? theme.colors.error : theme.colors.textPrimary },
          ]}
        >
          {icon} {label}
        </Text>
        <Text
          style={[
            styles.settingDescription,
            { color: isDanger ? theme.colors.error : theme.colors.textSecondary },
          ]}
        >
          {value}
        </Text>
      </View>
      <Text
        style={[
          styles.settingArrow,
          { color: isDanger ? theme.colors.error : theme.colors.textSecondary },
        ]}
      >
        →
      </Text>
    </TouchableOpacity>
  );

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
      >
        {/* Header */}
        <View
          style={[
            styles.header,
            { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border },
          ]}
        >
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={[styles.backButton, { color: theme.colors.textPrimary }]}>
              {t('back')}
            </Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
            {t('title')}
          </Text>
          <View style={{ width: 50 }} />
        </View>

        {/* Notifications Section */}
        <View style={styles.section}>
          {renderSectionHeader(t('sections.notifications'))}
          {renderToggleSetting(
            'pushNotifications',
            t('toggles.push.label'),
            t('toggles.push.desc'),
            settings.pushNotifications
          )}
          {renderToggleSetting(
            'emailNotifications',
            t('toggles.email.label'),
            t('toggles.email.desc'),
            settings.emailNotifications
          )}
          {renderToggleSetting(
            'smsNotifications',
            t('toggles.sms.label'),
            t('toggles.sms.desc'),
            settings.smsNotifications,
            false
          )}
        </View>

        {/* Privacy & Security Section */}
        <View style={styles.section}>
          {renderSectionHeader(t('sections.privacySecurity'))}
          {renderToggleSetting(
            'locationTracking',
            t('toggles.locationTracking.label'),
            t('toggles.locationTracking.desc'),
            settings.locationTracking
          )}
          {renderStandaloneToggleSetting(
            t('toggles.biometric.label'),
            t('toggles.biometric.desc'),
            appLockEnabled,
            handleToggleAppLock
          )}
          {renderMenuOption(
            '🔑',
            t('menu.changePassword.label'),
            t('menu.changePassword.desc'),
            () => Alert.alert(t('alerts.changePassword.title'), t('alerts.changePassword.message')),
            true
          )}
          {renderMenuOption(
            '🚫',
            t('menu.blockedUsers.label'),
            t('menu.blockedUsers.desc'),
            () => Alert.alert(t('alerts.blockedUsers.title'), t('alerts.blockedUsers.message')),
            false
          )}
        </View>

        {/* Ride Preferences Section */}
        <View style={styles.section}>
          {renderSectionHeader(t('sections.ridePreferences'))}
          {renderMenuOption(
            '🎵',
            t('menu.ridePreferences.label'),
            t('menu.ridePreferences.desc'),
            () => navigation.navigate('RidePreferences'),
            false
          )}
        </View>

        {/* App Preferences Section */}
        <View style={styles.section}>
          {renderSectionHeader(t('sections.appPreferences'))}

          {/* Data Usage */}
          <View
            style={[
              styles.settingRow,
              {
                backgroundColor: theme.colors.surface,
                borderBottomColor: theme.colors.border,
                borderBottomWidth: 1,
              },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.settingLabel, { color: theme.colors.textPrimary }]}>
                {t('dataUsage.label')}
              </Text>
              <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                {t('dataUsage.desc')}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.dataUsageOptions,
              { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border },
            ]}
          >
            {(['low', 'optimized', 'high'] as const).map((option) => (
              <TouchableOpacity
                key={option}
                style={[
                  styles.dataUsageButton,
                  {
                    backgroundColor:
                      settings.dataUsage === option
                        ? theme.colors.lime
                        : 'transparent',
                    borderColor: theme.colors.border,
                  },
                ]}
                onPress={() => handleDataUsageChange(option)}
              >
                <Text
                  style={[
                    styles.dataUsageButtonText,
                    {
                      color:
                        settings.dataUsage === option
                          ? '#1F1F1F'
                          : theme.colors.textSecondary,
                      fontWeight:
                        settings.dataUsage === option ? '700' : '500',
                    },
                  ]}
                >
                  {t(`dataUsage.${option}`)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {renderToggleSetting(
            'shareData',
            t('toggles.shareData.label'),
            t('toggles.shareData.desc'),
            settings.shareData
          )}
          {renderMenuOption(
            '🌍',
            t('menu.language.label'),
            LANGUAGE_NAMES[i18n.language] ?? LANGUAGE_NAMES.en,
            () => setShowLanguagePicker(true),
            true
          )}
          {renderMenuOption(
            '💵',
            t('menu.currency.label'),
            t('menu.currency.value'),
            () => Alert.alert(t('alerts.currency.title'), t('alerts.currency.message')),
            false
          )}
        </View>

        {/* Help & Support Section */}
        <View style={styles.section}>
          {renderSectionHeader(t('sections.helpSupport'))}
          {renderMenuOption(
            '❓',
            t('menu.helpCenter.label'),
            t('menu.helpCenter.desc'),
            () => Alert.alert(t('alerts.helpCenter.title'), t('alerts.helpCenter.message')),
            true
          )}
          {renderMenuOption(
            '💬',
            t('menu.contactSupport.label'),
            t('menu.contactSupport.desc'),
            () => Alert.alert(t('alerts.contactSupport.title'), t('alerts.contactSupport.message')),
            true
          )}
          {renderMenuOption(
            '📋',
            t('menu.termsPrivacy.label'),
            t('menu.termsPrivacy.desc'),
            () => Alert.alert(t('alerts.legal.title'), t('alerts.legal.message')),
            false
          )}
        </View>

        {/* About Section */}
        <View style={styles.section}>
          {renderSectionHeader(t('sections.about'))}
          <View
            style={[
              styles.settingRow,
              {
                backgroundColor: theme.colors.surface,
                borderBottomColor: theme.colors.border,
                borderBottomWidth: 1,
              },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.settingLabel, { color: theme.colors.textPrimary }]}>
                {t('about.appVersion')}
              </Text>
              <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                1.0.0
              </Text>
            </View>
          </View>
          <View
            style={[
              styles.settingRow,
              {
                backgroundColor: theme.colors.surface,
              },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.settingLabel, { color: theme.colors.textPrimary }]}>
                {t('about.buildNumber')}
              </Text>
              <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                2024.07.001
              </Text>
            </View>
          </View>
        </View>

        {/* Account Actions */}
        <View style={styles.section}>
          {renderSectionHeader(t('sections.account'))}
          {renderMenuOption(
            '🗑️',
            t('menu.clearCache.label'),
            t('menu.clearCache.desc'),
            () => {
              Alert.alert(t('alerts.clearCache.title'), t('alerts.clearCache.message'), [
                { text: t('alerts.clearCache.cancel'), style: 'cancel' },
                {
                  text: t('alerts.clearCache.clear'),
                  style: 'destructive',
                  onPress: () => Alert.alert(t('alerts.clearCache.successTitle'), t('alerts.clearCache.successMessage')),
                },
              ]);
            },
            true
          )}
          {renderMenuOption(
            '❌',
            isDeleting ? t('menu.deleteAccount.deletingLabel') : t('menu.deleteAccount.label'),
            t('menu.deleteAccount.desc'),
            () => {
              if (isDeleting) return;
              Alert.alert(
                t('alerts.deleteAccount.title'),
                t('alerts.deleteAccount.message'),
                [
                  { text: t('alerts.deleteAccount.cancel'), style: 'cancel' },
                  {
                    text: t('alerts.deleteAccount.continue'),
                    style: 'destructive',
                    onPress: () => {
                      setReauthPassword('');
                      setReauthError('');
                      setShowReauthModal(true);
                    },
                  },
                ]
              );
            },
            false,
            true
          )}
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      <Modal
        visible={showReauthModal}
        transparent
        animationType="fade"
        onRequestClose={() => !isDeleting && setShowReauthModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.textPrimary }]}>{t('reauthModal.title')}</Text>
            <Text style={[styles.modalSubtitle, { color: theme.colors.textSecondary }]}>
              {t('reauthModal.subtitle')}
            </Text>
            <TextInput
              style={[styles.modalInput, { color: theme.colors.textPrimary, borderColor: theme.colors.border }]}
              placeholder={t('reauthModal.passwordPlaceholder')}
              placeholderTextColor={theme.colors.textHint}
              secureTextEntry
              autoFocus
              value={reauthPassword}
              onChangeText={setReauthPassword}
              editable={!isDeleting}
            />
            {reauthError ? <Text style={styles.modalError}>{reauthError}</Text> : null}
            <View style={styles.modalButtonRow}>
              <TouchableOpacity
                style={[styles.modalButton, { borderColor: theme.colors.border }]}
                onPress={() => setShowReauthModal(false)}
                disabled={isDeleting}
              >
                <Text style={{ color: theme.colors.textPrimary }}>{t('reauthModal.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonDanger]}
                onPress={handleConfirmDelete}
                disabled={isDeleting}
              >
                {isDeleting ? <ActivityIndicator color="#fff" /> : <Text style={styles.modalButtonDangerText}>{t('reauthModal.deleteAccount')}</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <LanguagePickerModal visible={showLanguagePicker} onClose={() => setShowLanguagePicker(false)} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    width: '100%',
    borderRadius: 16,
    padding: 20,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 6,
  },
  modalSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 16,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  modalError: {
    color: '#FF6B6B',
    fontSize: 13,
    marginTop: 8,
  },
  modalButtonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalButtonDanger: {
    backgroundColor: '#FF6B6B',
    borderColor: '#FF6B6B',
  },
  modalButtonDangerText: {
    color: '#fff',
    fontWeight: '700',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    fontSize: 14,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  section: {
    marginVertical: 12,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  settingArrow: {
    fontSize: 16,
  },
  dataUsageOptions: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: 1,
  },
  dataUsageButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  dataUsageButtonText: {
    fontSize: 12,
  },
  bottomSpacer: {
    height: 20,
  },
});
