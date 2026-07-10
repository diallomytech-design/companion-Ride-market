import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { useSessionStore } from '@/store/session.store';
import { ScreenContainer } from '@/components/ScreenContainer';
import { getCompletedTripCount, uploadProfilePicture } from '@companion/shared';
import * as ImagePicker from 'expo-image-picker';
import { imageToArrayBuffer } from '@/utils/imageToArrayBuffer';

interface MenuItemProps {
  icon: string;
  label: string;
  onPress: () => void;
  theme: any;
  isDanger?: boolean;
}

const MenuItem: React.FC<MenuItemProps> = ({ icon, label, onPress, theme, isDanger = false }) => (
  <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
    <View
      style={[styles.menuItem, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}
    >
      <View style={styles.menuItemLeft}>
        <Text style={styles.menuIcon}>{icon}</Text>
        <Text
          style={[
            styles.menuLabel,
            { color: isDanger ? theme.colors.error : theme.colors.textPrimary, fontWeight: isDanger ? '600' : '500' },
          ]}
        >
          {label}
        </Text>
      </View>
      <Text style={[styles.menuArrow, { color: theme.colors.textSecondary }]}>→</Text>
    </View>
  </TouchableOpacity>
);

const StatCard: React.FC<{ icon: string; label: string; value: string; theme: any }> = ({
  icon,
  label,
  value,
  theme,
}) => (
  <View style={[styles.statCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
    <Text style={styles.statIcon}>{icon}</Text>
    <Text style={[styles.statValue, { color: theme.colors.textPrimary }]}>{value}</Text>
    <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>{label}</Text>
  </View>
);

export function ProfileScreen({ navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('profile');
  const session = useSessionStore();

  const [tripCount, setTripCount] = useState(0);
  const memberSinceYear = session.createdAt ? new Date(session.createdAt).getFullYear() : null;
  const [isLoading, setIsLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!session.userId) return;
      try {
        const response = await getCompletedTripCount(session.userId);
        setTripCount(response.count);
      } catch (err) {
        console.error('Failed to load profile stats:', err);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [session.userId]);

  const uploadAndSetAvatar = async (uri: string) => {
    if (!session.userId) return;
    setUploading(true);
    try {
      const arrayBuffer = await imageToArrayBuffer(uri);
      const { avatarUrl, error } = await uploadProfilePicture(session.userId, arrayBuffer);
      if (error) {
        Alert.alert(t('errors.genericTitle'), t('errors.uploadFailed'));
        return;
      }
      session.setSession({ avatarUri: avatarUrl });
    } finally {
      setUploading(false);
    }
  };

  const handleEditPhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(t('permission.title'), t('permission.message'));
      return;
    }

    const options: ImagePicker.ImagePickerOptions = {
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    };

    Alert.alert(t('photoAlert.title'), t('photoAlert.message'), [
      {
        text: t('photoAlert.takePhoto'),
        onPress: async () => {
          try {
            const result = await ImagePicker.launchCameraAsync(options);
            if (!result.canceled && result.assets[0]) {
              await uploadAndSetAvatar(result.assets[0].uri);
            }
          } catch (error) {
            Alert.alert(t('errors.genericTitle'), t('errors.captureFailed'));
          }
        },
      },
      {
        text: t('photoAlert.chooseFromLibrary'),
        onPress: async () => {
          try {
            const result = await ImagePicker.launchImageLibraryAsync(options);
            if (!result.canceled && result.assets[0]) {
              await uploadAndSetAvatar(result.assets[0].uri);
            }
          } catch (error) {
            Alert.alert(t('errors.genericTitle'), t('errors.selectFailed'));
          }
        },
      },
      { text: t('photoAlert.cancel'), style: 'cancel' },
    ]);
  };

  const handleLogout = () => {
    Alert.alert(t('signOutAlert.title'), t('signOutAlert.message'), [
      { text: t('signOutAlert.cancel'), style: 'cancel' },
      {
        text: t('signOutAlert.confirm'),
        style: 'destructive',
        onPress: async () => {
          await session.signOut();
        },
      },
    ]);
  };

  const getInitials = () => {
    const first = session.firstName?.charAt(0) || '';
    const last = session.lastName?.charAt(0) || '';
    return `${first}${last}`.toUpperCase() || 'U';
  };

  return (
    <ScreenContainer edges={['top']}>
      <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.profileSection}>
            <TouchableOpacity onPress={handleEditPhoto} disabled={uploading} activeOpacity={0.7}>
              <View
                style={[styles.avatarContainer, { backgroundColor: uploading ? theme.colors.border : theme.colors.lime }]}
              >
                {session.avatarUri ? (
                  <Image source={{ uri: session.avatarUri }} style={styles.avatar} />
                ) : (
                  <Text style={[styles.avatarInitials, { color: '#1F1F1F' }]}>{getInitials()}</Text>
                )}

                {uploading && (
                  <View style={styles.loadingOverlay}>
                    <ActivityIndicator size="small" color="#1F1F1F" />
                  </View>
                )}

                {!uploading && (
                  <View style={[styles.editBadge, { backgroundColor: theme.colors.lime }]}>
                    <Text style={styles.editBadgeIcon}>📷</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>

            <View style={styles.userInfo}>
              <Text style={[styles.userName, { color: theme.colors.textPrimary }]}>
                {session.firstName && session.lastName
                  ? `${session.firstName} ${session.lastName}`
                  : session.firstName || session.lastName || t('defaultName')}
              </Text>
              <Text style={[styles.userEmail, { color: theme.colors.textSecondary }]}>
                {session.email || session.phone}
              </Text>
              <TouchableOpacity onPress={() => navigation.navigate('ProfileEdit')}>
                <Text style={[styles.editLink, { color: theme.colors.lime }]}>{t('editLink')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Stats */}
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color={theme.colors.lime} />
          </View>
        ) : (
          <View style={styles.statsContainer}>
            <StatCard icon="🚗" label={t('stats.tripsTaken')} value={`${tripCount}`} theme={theme} />
            <StatCard icon="📅" label={t('stats.memberSince')} value={memberSinceYear ? `${memberSinceYear}` : '—'} theme={theme} />
          </View>
        )}

        {/* Menu Items */}
        <View style={styles.menuSection}>
          <MenuItem icon="👤" label={t('menu.editProfile')} onPress={() => navigation.navigate('ProfileEdit')} theme={theme} />
          <MenuItem
            icon="🎚️"
            label={t('menu.ridePreferences')}
            onPress={() => navigation.navigate('RidePreferences')}
            theme={theme}
          />
          <MenuItem
            icon="📊"
            label={t('menu.tripAnalytics')}
            onPress={() => navigation.navigate('TripAnalytics')}
            theme={theme}
          />
          <MenuItem icon="⚙️" label={t('menu.settings')} onPress={() => navigation.navigate('Settings')} theme={theme} />
          <MenuItem
            icon="❓"
            label={t('menu.helpSupport')}
            onPress={() => Alert.alert(t('supportAlert.title'), t('supportAlert.message'))}
            theme={theme}
          />
          <MenuItem icon="🚪" label={t('menu.signOut')} onPress={handleLogout} theme={theme} isDanger />
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  contentContainer: {
    paddingBottom: 20,
  },
  header: {
    paddingHorizontal: 24,
    paddingVertical: 24,
    marginBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#3D3D3D',
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 20,
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarInitials: {
    fontSize: 36,
    fontWeight: '700',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#1F1F1F',
  },
  editBadgeIcon: {
    fontSize: 16,
  },
  userInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  userName: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    marginBottom: 12,
  },
  editLink: {
    fontSize: 14,
    fontWeight: '600',
  },
  loadingContainer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  statIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  menuSection: {
    marginHorizontal: 24,
    borderRadius: 12,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  menuIcon: {
    fontSize: 20,
  },
  menuLabel: {
    fontSize: 16,
  },
  menuArrow: {
    fontSize: 16,
  },
});
