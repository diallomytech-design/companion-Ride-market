import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { useSessionStore } from '../../store/session.store';
import { getDriverProfile } from '@companion/shared';

interface DriverProfileData {
  id: string;
  vehicle_type: string;
  license_plate: string;
  car_image_url?: string;
  years_active: number;
  verified: boolean;
}

export function ProfileScreen() {
  const theme = useTheme();
  const email = useSessionStore((s) => s.email);
  const firstName = useSessionStore((s) => s.firstName);
  const lastName = useSessionStore((s) => s.lastName);
  const avatarUri = useSessionStore((s) => s.avatarUri);
  const driverId = useSessionStore((s) => s.driverId);
  const signOut = useSessionStore((s) => s.signOut);

  const [profile, setProfile] = useState<DriverProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      if (!driverId) return;
      setIsLoading(true);
      const response = await getDriverProfile(driverId);
      if (response.data) {
        setProfile(response.data);
      }
    } catch (err) {
      console.error('Failed to load profile:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            setIsSigningOut(true);
            try {
              await signOut();
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'Failed to sign out');
              setIsSigningOut(false);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View
            style={[
              styles.avatarContainer,
              {
                backgroundColor: theme.colors.lime + '20',
                borderColor: theme.colors.lime,
              },
            ]}
          >
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatar} />
            ) : (
              <Text style={styles.avatarPlaceholder}>👤</Text>
            )}
          </View>

          <View style={styles.profileInfo}>
            <Text style={[styles.fullName, { color: theme.colors.textPrimary }]}>
              {firstName} {lastName}
            </Text>
            <Text style={[styles.email, { color: theme.colors.textSecondary }]}>{email}</Text>
          </View>
        </View>

        {/* Vehicle Information */}
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color={theme.colors.lime} />
          </View>
        ) : profile ? (
          <>
            <View
              style={[
                styles.section,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
                Vehicle Information
              </Text>

              {profile.car_image_url && (
                <View style={styles.carImageContainer}>
                  <Image source={{ uri: profile.car_image_url }} style={styles.carImage} />
                </View>
              )}

              <View style={styles.infoItem}>
                <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>
                  Vehicle Type
                </Text>
                <Text style={[styles.infoValue, { color: theme.colors.textPrimary }]}>
                  {profile.vehicle_type.charAt(0).toUpperCase() + profile.vehicle_type.slice(1)}
                </Text>
              </View>

              <View style={styles.infoItem}>
                <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>
                  License Plate
                </Text>
                <Text style={[styles.infoValue, { color: theme.colors.textPrimary }]}>
                  {profile.license_plate}
                </Text>
              </View>

              <View style={styles.infoItem}>
                <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>
                  Years Driving
                </Text>
                <Text style={[styles.infoValue, { color: theme.colors.textPrimary }]}>
                  {profile.years_active}+
                </Text>
              </View>

              <View style={styles.infoItem}>
                <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>
                  Verification Status
                </Text>
                <View
                  style={[
                    styles.verificationBadge,
                    {
                      backgroundColor: profile.verified ? theme.colors.lime + '20' : theme.colors.error + '20',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.verificationText,
                      {
                        color: profile.verified ? theme.colors.lime : theme.colors.error,
                      },
                    ]}
                  >
                    {profile.verified ? '✓ Verified' : '⚠ Pending'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Statistics */}
            <View
              style={[
                styles.section,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
                Statistics
              </Text>

              <View style={styles.statsGrid}>
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: theme.colors.lime }]}>4.8</Text>
                  <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                    Rating
                  </Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: theme.colors.lime }]}>47</Text>
                  <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                    Trips
                  </Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: theme.colors.lime }]}>$1,245</Text>
                  <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                    Earned
                  </Text>
                </View>
              </View>
            </View>
          </>
        ) : null}

        {/* Settings */}
        <View style={styles.settingsContainer}>
          <TouchableOpacity
            onPress={handleSignOut}
            disabled={isSigningOut}
            style={[
              styles.signOutButton,
              {
                borderColor: theme.colors.error,
                opacity: isSigningOut ? 0.6 : 1,
              },
            ]}
          >
            {isSigningOut ? (
              <ActivityIndicator size="small" color={theme.colors.error} />
            ) : (
              <Text style={[styles.signOutButtonText, { color: theme.colors.error }]}>
                Sign Out
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 30,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  avatarPlaceholder: {
    fontSize: 36,
  },
  profileInfo: {
    flex: 1,
  },
  fullName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  email: {
    fontSize: 13,
  },
  section: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
  },
  carImageContainer: {
    height: 180,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
  },
  carImage: {
    width: '100%',
    height: '100%',
  },
  infoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(204, 255, 0, 0.1)',
  },
  infoLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  verificationBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  verificationText: {
    fontSize: 12,
    fontWeight: '600',
  },
  loadingContainer: {
    paddingVertical: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
  },
  statDivider: {
    width: 1,
    backgroundColor: 'rgba(204, 255, 0, 0.2)',
  },
  settingsContainer: {
    marginBottom: 20,
  },
  signOutButton: {
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  signOutButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
