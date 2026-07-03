import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

export function SettingsScreen({ navigation }: any) {
  const theme = useTheme();

  const [settings, setSettings] = useState({
    pushNotifications: true,
    emailNotifications: false,
    smsNotifications: true,
    locationTracking: true,
    biometric: true,
    shareData: true,
    dataUsage: 'optimized',
  });

  const handleToggle = (key: keyof typeof settings) => {
    setSettings((prev) => ({
      ...prev,
      [key]: !prev[key] as any,
    }));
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
              ← Back
            </Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
            Settings
          </Text>
          <View style={{ width: 50 }} />
        </View>

        {/* Notifications Section */}
        <View style={styles.section}>
          {renderSectionHeader('NOTIFICATIONS')}
          {renderToggleSetting(
            'pushNotifications',
            '🔔 Push Notifications',
            'Get trip alerts and updates',
            settings.pushNotifications
          )}
          {renderToggleSetting(
            'emailNotifications',
            '📧 Email Notifications',
            'Trip summaries and receipts',
            settings.emailNotifications
          )}
          {renderToggleSetting(
            'smsNotifications',
            '💬 SMS Notifications',
            'Critical updates via text',
            settings.smsNotifications,
            false
          )}
        </View>

        {/* Privacy & Security Section */}
        <View style={styles.section}>
          {renderSectionHeader('PRIVACY & SECURITY')}
          {renderToggleSetting(
            'locationTracking',
            '📍 Location Tracking',
            'Allow real-time location sharing',
            settings.locationTracking
          )}
          {renderToggleSetting(
            'biometric',
            '🔐 Biometric Login',
            'Use fingerprint or face ID',
            settings.biometric
          )}
          {renderMenuOption(
            '🔑',
            'Change Password',
            'Update your account password',
            () => Alert.alert('Change Password', 'Feature coming soon'),
            true
          )}
          {renderMenuOption(
            '🚫',
            'Blocked Users',
            'Manage blocked contacts',
            () => Alert.alert('Blocked Users', 'No users blocked'),
            false
          )}
        </View>

        {/* Ride Preferences Section */}
        <View style={styles.section}>
          {renderSectionHeader('RIDE PREFERENCES')}
          {renderMenuOption(
            '🎵',
            'Ride Preferences',
            'Music, temperature, conversation & more',
            () => navigation.navigate('RidePreferences'),
            false
          )}
        </View>

        {/* App Preferences Section */}
        <View style={styles.section}>
          {renderSectionHeader('APP PREFERENCES')}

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
                📊 Data Usage
              </Text>
              <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                Optimize app performance
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.dataUsageOptions,
              { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border },
            ]}
          >
            {['Low', 'Optimized', 'High'].map((option) => (
              <TouchableOpacity
                key={option}
                style={[
                  styles.dataUsageButton,
                  {
                    backgroundColor:
                      settings.dataUsage === option.toLowerCase()
                        ? theme.colors.lime
                        : 'transparent',
                    borderColor: theme.colors.border,
                  },
                ]}
                onPress={() => handleDataUsageChange(option.toLowerCase())}
              >
                <Text
                  style={[
                    styles.dataUsageButtonText,
                    {
                      color:
                        settings.dataUsage === option.toLowerCase()
                          ? '#1F1F1F'
                          : theme.colors.textSecondary,
                      fontWeight:
                        settings.dataUsage === option.toLowerCase() ? '700' : '500',
                    },
                  ]}
                >
                  {option}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {renderToggleSetting(
            'shareData',
            '📈 Share Usage Data',
            'Help us improve the app',
            settings.shareData
          )}
          {renderMenuOption(
            '🌍',
            'Language',
            'English (US)',
            () => Alert.alert('Language', 'Select your preferred language'),
            true
          )}
          {renderMenuOption(
            '💵',
            'Currency',
            'USD ($)',
            () => Alert.alert('Currency', 'Select your preferred currency'),
            false
          )}
        </View>

        {/* Help & Support Section */}
        <View style={styles.section}>
          {renderSectionHeader('HELP & SUPPORT')}
          {renderMenuOption(
            '❓',
            'Help Center',
            'FAQs and troubleshooting',
            () => Alert.alert('Help Center', 'Browse FAQs and support articles'),
            true
          )}
          {renderMenuOption(
            '💬',
            'Contact Support',
            'Get help from our team',
            () => Alert.alert('Contact Support', 'Email: support@companion.app'),
            true
          )}
          {renderMenuOption(
            '📋',
            'Terms & Privacy',
            'Legal documents',
            () => Alert.alert('Legal', 'View terms and privacy policy'),
            false
          )}
        </View>

        {/* About Section */}
        <View style={styles.section}>
          {renderSectionHeader('ABOUT')}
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
                App Version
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
                Build Number
              </Text>
              <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                2024.07.001
              </Text>
            </View>
          </View>
        </View>

        {/* Account Actions */}
        <View style={styles.section}>
          {renderSectionHeader('ACCOUNT')}
          {renderMenuOption(
            '🗑️',
            'Clear Cache',
            'Free up space',
            () => {
              Alert.alert('Clear Cache', 'Remove cached data?', [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Clear',
                  style: 'destructive',
                  onPress: () => Alert.alert('Success', 'Cache cleared'),
                },
              ]);
            },
            true
          )}
          {renderMenuOption(
            '❌',
            'Delete Account',
            'Permanently remove account',
            () => {
              Alert.alert(
                'Delete Account',
                'This action cannot be undone. All data will be permanently deleted.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => Alert.alert('Account deleted'),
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
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
