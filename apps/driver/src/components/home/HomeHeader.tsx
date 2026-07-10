import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Avatar } from './Avatar';
import { VerifiedBadge } from './VerifiedBadge';

export interface HomeHeaderProps {
  driverName: string; // e.g. "Abu" — first name only
  avatarUri?: string | null;
  verified: boolean;
  onAvatarPress?: () => void; // tapping avatar (e.g. to change profile picture or go to profile)
  onNotificationPress?: () => void;
}

function getGreetingKey(): string {
  const hour = new Date().getHours();

  if (hour < 12) {
    return 'greeting.morning';
  }

  if (hour < 17) {
    return 'greeting.afternoon';
  }

  return 'greeting.evening';
}

export function HomeHeader({
  driverName,
  avatarUri,
  verified,
  onAvatarPress,
  onNotificationPress,
}: HomeHeaderProps) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation('home');
  const greeting = t(getGreetingKey());

  return (
    <View style={[styles.container, { paddingTop: 20 + insets.top }]}>
      <View style={styles.logoSection}>
        <View style={styles.logoBadge}>
          <Image
            source={require('../../../assets/images/logo.png')}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>
        <View>
          <Text style={styles.appName}>Companion</Text>
          <Text style={styles.appTagline}>{t('header.tagline')}</Text>
        </View>
      </View>

      <View style={styles.row}>
        <View style={styles.textColumn}>
          <Text style={styles.greeting}>{greeting}</Text>
          <Text style={styles.name}>{driverName}</Text>
        </View>

        <View style={styles.rightGroup}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={onNotificationPress}
            style={styles.bellButton}
          >
            <Text style={styles.bellIcon}>🔔</Text>
          </TouchableOpacity>

          <TouchableOpacity activeOpacity={0.7} onPress={onAvatarPress}>
            <View style={styles.badgeColumn}>
              {verified ? <VerifiedBadge label={t('header.idVerified')} dark small /> : null}
              <VerifiedBadge label={t('header.driverBadge')} dark small />
            </View>
          </TouchableOpacity>

          <Avatar
            imageUri={avatarUri}
            name={driverName}
            size={48}
            showBorder
            showEditBadge
            onPress={onAvatarPress}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1A1A1A',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    paddingHorizontal: 24,
    paddingBottom: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  logoSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  logoBadge: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#A4FF00',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoImage: {
    height: 48,
    width: 48,
    borderRadius: 24,
  },
  appName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  appTagline: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  textColumn: {
    flexShrink: 1,
  },
  greeting: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13,
  },
  name: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
    marginTop: 2,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bellButton: {
    padding: 4,
  },
  bellIcon: {
    fontSize: 20,
  },
  badgeColumn: {
    gap: 4,
  },
});
