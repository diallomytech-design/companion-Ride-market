import React, { useState } from 'react';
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
import { useTheme } from '@/theme/ThemeProvider';
import { useSessionStore } from '@/store/session.store';
import { ScreenContainer } from '@/components/ScreenContainer';
import * as ImagePicker from 'expo-image-picker';

interface MenuItemProps {
  icon: string;
  label: string;
  value?: string;
  onPress: () => void;
  theme: any;
  isDanger?: boolean;
}

const MenuItem: React.FC<MenuItemProps> = ({
  icon,
  label,
  value,
  onPress,
  theme,
  isDanger = false,
}) => (
  <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
    <View
      style={[
        styles.menuItem,
        {
          backgroundColor: theme.colors.surface,
          borderBottomColor: theme.colors.border,
        },
      ]}
    >
      <View style={styles.menuItemLeft}>
        <Text style={styles.menuIcon}>{icon}</Text>
        <Text
          style={[
            styles.menuLabel,
            {
              color: isDanger ? theme.colors.error : theme.colors.textPrimary,
              fontWeight: isDanger ? '600' : '500',
            },
          ]}
        >
          {label}
        </Text>
      </View>
      {value && (
        <Text
          style={[
            styles.menuValue,
            { color: theme.colors.textSecondary },
          ]}
        >
          {value}
        </Text>
      )}
      <Text style={[styles.menuArrow, { color: theme.colors.textSecondary }]}>
        →
      </Text>
    </View>
  </TouchableOpacity>
);

const StatCard: React.FC<{
  icon: string;
  label: string;
  value: string;
  theme: any;
}> = ({ icon, label, value, theme }) => (
  <View
    style={[
      styles.statCard,
      {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
      },
    ]}
  >
    <Text style={styles.statIcon}>{icon}</Text>
    <Text
      style={[
        styles.statValue,
        { color: theme.colors.textPrimary },
      ]}
    >
      {value}
    </Text>
    <Text
      style={[
        styles.statLabel,
        { color: theme.colors.textSecondary },
      ]}
    >
      {label}
    </Text>
  </View>
);

export function ProfileScreen({ navigation }: any) {
  const theme = useTheme();
  const session = useSessionStore();
  const [uploading, setUploading] = useState(false);

  const handleEditPhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'Camera access is needed to change your profile picture'
      );
      return;
    }

    const options: ImagePicker.ImagePickerOptions = {
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    };

    Alert.alert('Profile Picture', 'Choose an option', [
      {
        text: 'Take Photo',
        onPress: async () => {
          try {
            const result = await ImagePicker.launchCameraAsync(options);
            if (!result.canceled && result.assets[0]) {
              setUploading(true);
              await session.setAvatar(result.assets[0].uri);
              setUploading(false);
              Alert.alert('Success', 'Profile picture updated');
            }
          } catch (error) {
            Alert.alert('Error', 'Failed to capture photo');
            setUploading(false);
          }
        },
      },
      {
        text: 'Choose from Library',
        onPress: async () => {
          try {
            const result = await ImagePicker.launchImageLibraryAsync(options);
            if (!result.canceled && result.assets[0]) {
              setUploading(true);
              await session.setAvatar(result.assets[0].uri);
              setUploading(false);
              Alert.alert('Success', 'Profile picture updated');
            }
          } catch (error) {
            Alert.alert('Error', 'Failed to select photo');
            setUploading(false);
          }
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await session.signOut();
          // RootNavigator automatically swaps Auth/Main based on isAuthenticated()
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
      <ScrollView
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View
          style={[
            styles.header,
            { backgroundColor: theme.colors.surface },
          ]}
        >
          <View style={styles.profileSection}>
            {/* Profile Picture */}
            <TouchableOpacity
              onPress={handleEditPhoto}
              disabled={uploading}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.avatarContainer,
                  {
                    backgroundColor: uploading
                      ? theme.colors.border
                      : theme.colors.lime,
                  },
                ]}
              >
                {session.avatarUri ? (
                  <Image
                    source={{ uri: session.avatarUri }}
                    style={styles.avatar}
                  />
                ) : (
                  <Text
                    style={[
                      styles.avatarInitials,
                      { color: '#1F1F1F' },
                    ]}
                  >
                    {getInitials()}
                  </Text>
                )}

                {uploading && (
                  <View style={styles.loadingOverlay}>
                    <ActivityIndicator
                      size="small"
                      color="#1F1F1F"
                    />
                  </View>
                )}

                {!uploading && (
                  <View
                    style={[
                      styles.editBadge,
                      { backgroundColor: theme.colors.lime },
                    ]}
                  >
                    <Text style={styles.editBadgeIcon}>📷</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>

            {/* User Info */}
            <View style={styles.userInfo}>
              <Text
                style={[
                  styles.userName,
                  { color: theme.colors.textPrimary },
                ]}
              >
                {session.firstName && session.lastName
                  ? `${session.firstName} ${session.lastName}`
                  : session.firstName || session.lastName || 'User'}
              </Text>
              <Text
                style={[
                  styles.userEmail,
                  { color: theme.colors.textSecondary },
                ]}
              >
                {session.email || session.phone}
              </Text>
              <TouchableOpacity onPress={() => navigation.navigate('ProfileEdit')}>
                <Text
                  style={[
                    styles.editLink,
                    { color: theme.colors.lime },
                  ]}
                >
                  Edit Profile
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Stats Section */}
        <View style={styles.statsContainer}>
          <StatCard
            icon="⭐"
            label="Rating"
            value="4.9"
            theme={theme}
          />
          <StatCard
            icon="🚗"
            label="Trips"
            value="0"
            theme={theme}
          />
          <StatCard
            icon="📅"
            label="Member"
            value="2026"
            theme={theme}
          />
        </View>

        {/* Rating Card */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <View style={styles.cardHeader}>
            <Text
              style={[
                styles.cardTitle,
                { color: theme.colors.textSecondary },
              ]}
            >
              PASSENGER RATING
            </Text>
          </View>
          <View style={styles.ratingContent}>
            <View style={styles.ratingStars}>
              <Text style={styles.starIcon}>⭐</Text>
              <Text style={styles.starIcon}>⭐</Text>
              <Text style={styles.starIcon}>⭐</Text>
              <Text style={styles.starIcon}>⭐</Text>
              <Text style={styles.starIcon}>⭐</Text>
            </View>
            <Text
              style={[
                styles.ratingValue,
                { color: theme.colors.lime },
              ]}
            >
              4.9
            </Text>
          </View>
          <Text
            style={[
              styles.ratingDescription,
              { color: theme.colors.textSecondary },
            ]}
          >
            Reliable and respectful
          </Text>
        </View>

        {/* Badges Section */}
        <View style={styles.badgesSection}>
          <Text
            style={[
              styles.sectionTitle,
              { color: theme.colors.textSecondary },
            ]}
          >
            BADGES & RECOGNITION
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.badgesScroll}
          >
            <BadgeItem icon="👍" label="Courteous" theme={theme} />
            <BadgeItem icon="⏰" label="On Time" theme={theme} />
            <BadgeItem icon="✓" label="No Cancellations" theme={theme} />
            <BadgeItem icon="✓" label="Verified" theme={theme} />
          </ScrollView>
        </View>

        {/* Safety Section */}
        <View
          style={[
            styles.safetyCard,
            {
              backgroundColor: theme.colors.lime + '15',
              borderColor: theme.colors.lime + '40',
            },
          ]}
        >
          <View style={styles.safetyHeader}>
            <View
              style={[
                styles.safetyIcon,
                { backgroundColor: theme.colors.lime + '25' },
              ]}
            >
              <Text style={styles.safetyIconText}>🛡️</Text>
            </View>
            <View style={styles.safetyInfo}>
              <Text
                style={[
                  styles.safetyTitle,
                  { color: theme.colors.lime },
                ]}
              >
                Identity Verified
              </Text>
              <Text
                style={[
                  styles.safetySubtitle,
                  { color: theme.colors.textSecondary },
                ]}
              >
                Government ID verified & approved
              </Text>
            </View>
          </View>
        </View>

        {/* Menu Items */}
        <View style={styles.menuSection}>
          <MenuItem
            icon="👤"
            label="Edit Profile"
            onPress={() => navigation.navigate('ProfileEdit')}
            theme={theme}
          />
          <MenuItem
            icon="💳"
            label="Payment Methods"
            onPress={() => navigation.navigate('PaymentMethods')}
            theme={theme}
          />
          <MenuItem
            icon="📜"
            label="Payment History"
            onPress={() => navigation.navigate('PaymentHistory')}
            theme={theme}
          />
          <MenuItem
            icon="💰"
            label="Wallet"
            onPress={() => navigation.navigate('Wallet')}
            theme={theme}
          />
          <MenuItem
            icon="📍"
            label="Saved Places"
            onPress={() => navigation.navigate('SavedPlaces')}
            theme={theme}
          />
          <MenuItem
            icon="🎟️"
            label="Promo Codes"
            onPress={() => navigation.navigate('PromoCodes')}
            theme={theme}
          />
          <MenuItem
            icon="📊"
            label="Trip Analytics"
            onPress={() => navigation.navigate('TripAnalytics')}
            theme={theme}
          />
          <MenuItem
            icon="🎁"
            label="Referral Program"
            onPress={() => navigation.navigate('Referral')}
            theme={theme}
          />
          <MenuItem
            icon="🚨"
            label="Safety & SOS"
            onPress={() => navigation.navigate('Safety')}
            theme={theme}
          />
          <MenuItem
            icon="🆘"
            label="Emergency Contacts"
            onPress={() => navigation.navigate('EmergencyContacts')}
            theme={theme}
          />
          <MenuItem
            icon="⚙️"
            label="Settings"
            onPress={() => navigation.navigate('Settings')}
            theme={theme}
          />
          <MenuItem
            icon="❓"
            label="Help & Support"
            onPress={() => {
              Alert.alert('Support', 'Contact support@companion.app');
            }}
            theme={theme}
          />
          <MenuItem
            icon="🚪"
            label="Sign Out"
            onPress={handleLogout}
            theme={theme}
            isDanger
          />
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </ScreenContainer>
  );
}

const BadgeItem: React.FC<{ icon: string; label: string; theme: any }> = ({
  icon,
  label,
  theme,
}) => (
  <View
    style={[
      styles.badgeItem,
      {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
      },
    ]}
  >
    <Text style={styles.badgeIcon}>{icon}</Text>
    <Text
      style={[
        styles.badgeLabel,
        { color: theme.colors.textPrimary },
      ]}
    >
      {label}
    </Text>
  </View>
);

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
  card: {
    marginHorizontal: 24,
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 24,
  },
  cardHeader: {
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  ratingContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 12,
  },
  ratingStars: {
    flexDirection: 'row',
    gap: 4,
  },
  starIcon: {
    fontSize: 18,
  },
  ratingValue: {
    fontSize: 28,
    fontWeight: '700',
  },
  ratingDescription: {
    fontSize: 13,
  },
  badgesSection: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  badgesScroll: {
    flexGrow: 0,
  },
  badgeItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginRight: 12,
    alignItems: 'center',
  },
  badgeIcon: {
    fontSize: 20,
    marginBottom: 6,
  },
  badgeLabel: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  safetyCard: {
    marginHorizontal: 24,
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 24,
  },
  safetyHeader: {
    flexDirection: 'row',
    gap: 16,
  },
  safetyIcon: {
    width: 50,
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  safetyIconText: {
    fontSize: 24,
  },
  safetyInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  safetyTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  safetySubtitle: {
    fontSize: 12,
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
  menuValue: {
    fontSize: 14,
    marginRight: 8,
  },
  menuArrow: {
    fontSize: 16,
  },
});
