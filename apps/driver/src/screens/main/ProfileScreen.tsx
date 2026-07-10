import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme/ThemeProvider';
import { useSessionStore } from '../../store/session.store';
import { useProfilePictureUpload } from '../../hooks/useProfilePictureUpload';
import { getDriverProfile, deleteAccount, supabase, type Driver } from '@companion/shared';
import { Avatar } from '../../components/home/Avatar';
import { LanguagePickerModal } from '../../components/LanguagePickerModal';
import { translateErrorMessage } from '../../i18n';

const LANGUAGE_NAMES: Record<string, string> = { en: 'English (US)', fr: 'Français', es: 'Español' };

interface StatCardProps {
  icon: string;
  label: string;
  value: string;
}

function StatCard({ icon, label, value }: StatCardProps) {
  const theme = useTheme();
  return (
    <View
      style={[styles.statCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
    >
      <Text style={styles.statIcon}>{icon}</Text>
      <Text style={[styles.statValue, { color: theme.colors.textPrimary }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

interface BadgeItemProps {
  icon: string;
  label: string;
}

function BadgeItem({ icon, label }: BadgeItemProps) {
  const theme = useTheme();
  return (
    <View
      style={[styles.badgeItem, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
    >
      <Text style={styles.badgeIcon}>{icon}</Text>
      <Text style={[styles.badgeLabel, { color: theme.colors.textPrimary }]}>{label}</Text>
    </View>
  );
}

interface MenuItemProps {
  icon: string;
  label: string;
  onPress: () => void;
  isDanger?: boolean;
  isLoading?: boolean;
}

function MenuItem({ icon, label, onPress, isDanger, isLoading }: MenuItemProps) {
  const theme = useTheme();
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} disabled={isLoading}>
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
        {isLoading ? (
          <ActivityIndicator size="small" color={theme.colors.error} />
        ) : (
          <Text style={[styles.menuArrow, { color: theme.colors.textSecondary }]}>→</Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

export function ProfileScreen({ navigation }: any) {
  const theme = useTheme();
  const { t, i18n } = useTranslation('profile');
  const insets = useSafeAreaInsets();
  const firstName = useSessionStore((s) => s.firstName);
  const lastName = useSessionStore((s) => s.lastName);
  const email = useSessionStore((s) => s.email);
  const avatarUri = useSessionStore((s) => s.avatarUri);
  const driverId = useSessionStore((s) => s.driverId);
  const signOut = useSessionStore((s) => s.signOut);

  const { isUploading, pickAndUploadPhoto } = useProfilePictureUpload();

  const [profile, setProfile] = useState<Driver | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showReauthModal, setShowReauthModal] = useState(false);
  const [reauthPassword, setReauthPassword] = useState('');
  const [reauthError, setReauthError] = useState('');
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      if (!driverId) return;
      try {
        setIsLoading(true);
        const response = await getDriverProfile(driverId);
        if (response.data) setProfile(response.data as unknown as Driver);
      } catch (err) {
        console.error('Failed to load profile:', err);
      } finally {
        setIsLoading(false);
      }
    };
    loadProfile();
  }, [driverId]);

  const handleSignOut = () => {
    Alert.alert(t('alerts.signOutTitle'), t('alerts.signOutMessage'), [
      { text: t('alerts.cancel'), style: 'cancel' },
      {
        text: t('alerts.signOutTitle'),
        style: 'destructive',
        onPress: async () => {
          setIsSigningOut(true);
          try {
            await signOut();
          } catch (err: any) {
            Alert.alert(t('alerts.errorTitle'), err?.message ? translateErrorMessage(err.message) : t('alerts.signOutErrorFallback'));
            setIsSigningOut(false);
          }
        },
      },
    ]);
  };

  // Security audit finding MOB-03: account deletion used to be a single
  // confirm-alert tap away with no re-authentication — a momentarily
  // unlocked, unattended phone was enough to permanently delete the account.
  const handleDeleteAccount = () => {
    if (isDeleting) return;
    Alert.alert(
      t('alerts.deleteAccountTitle'),
      t('alerts.deleteAccountMessage'),
      [
        { text: t('alerts.cancel'), style: 'cancel' },
        {
          text: t('alerts.continue'),
          style: 'destructive',
          onPress: () => {
            setReauthPassword('');
            setReauthError('');
            setShowReauthModal(true);
          },
        },
      ]
    );
  };

  const handleConfirmDelete = async () => {
    if (!email) {
      setReauthError(t('reauthModal.confirmError'));
      return;
    }
    if (!reauthPassword) {
      setReauthError(t('reauthModal.missingPasswordError'));
      return;
    }

    setIsDeleting(true);
    setReauthError('');

    const { error: reauthErr } = await supabase.auth.signInWithPassword({ email, password: reauthPassword });
    if (reauthErr) {
      setIsDeleting(false);
      setReauthError(t('reauthModal.incorrectPasswordError'));
      return;
    }

    const { error } = await deleteAccount();
    if (error) {
      setIsDeleting(false);
      setReauthError((error as any)?.message || t('reauthModal.deleteErrorFallback'));
      return;
    }

    setShowReauthModal(false);
    await signOut();
  };

  const fullName = [firstName, lastName].filter(Boolean).join(' ') || t('defaultName');
  const memberSinceYear = profile?.created_at ? new Date(profile.created_at).getFullYear() : null;

  const badges = [
    profile?.verified && { icon: '✓', label: t('badges.verified') },
    profile?.background_checked && { icon: '🛡️', label: t('badges.backgroundChecked') },
    profile?.insurance_verified && { icon: '📄', label: t('badges.insured') },
    profile?.cancellation_rate === 0 && { icon: '👍', label: t('badges.noCancellations') },
  ].filter(Boolean) as BadgeItemProps[];

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View
          style={[
            styles.header,
            { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border, paddingTop: insets.top + 24 },
          ]}
        >
          <View style={styles.profileSection}>
            <Avatar
              imageUri={avatarUri}
              name={fullName}
              size={100}
              showBorder
              showEditBadge={!isUploading}
              onPress={isUploading ? undefined : pickAndUploadPhoto}
            />
            <View style={styles.userInfo}>
              <Text style={[styles.userName, { color: theme.colors.textPrimary }]}>{fullName}</Text>
              <Text style={[styles.userEmail, { color: theme.colors.textSecondary }]}>{email}</Text>
            </View>
          </View>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color={theme.colors.lime} />
          </View>
        ) : profile ? (
          <>
            {/* Stats */}
            <View style={styles.statsContainer}>
              <StatCard icon="⭐" label={t('stats.rating', { ns: 'home' })} value={profile.rating.toFixed(1)} />
              <StatCard icon="🚗" label={t('stats.trips', { ns: 'home' })} value={`${profile.total_trips}`} />
              <StatCard icon="📅" label={t('memberSince')} value={memberSinceYear ? `${memberSinceYear}` : '—'} />
            </View>

            {/* Vehicle */}
            <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
              <Text style={[styles.cardTitle, { color: theme.colors.textSecondary }]}>{t('yourVehicle')}</Text>
              <View style={styles.vehicleRow}>
                <Text style={[styles.vehicleValue, { color: theme.colors.textPrimary }]}>
                  {t(`vehicleTypes.${profile.vehicle_type}`, { ns: 'editProfile', defaultValue: profile.vehicle_type.charAt(0).toUpperCase() + profile.vehicle_type.slice(1) })}
                </Text>
                <Text style={[styles.vehiclePlate, { color: theme.colors.textSecondary }]}>
                  {profile.license_plate}
                </Text>
              </View>
              <Text style={[styles.vehicleYears, { color: theme.colors.textSecondary }]}>
                {t('yearsDriving', { count: profile.years_active })}
              </Text>
            </View>

            {/* Badges */}
            {badges.length > 0 && (
              <View style={styles.badgesSection}>
                <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
                  {t('badgesRecognition')}
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.badgesScroll}>
                  {badges.map((badge) => (
                    <BadgeItem key={badge.label} icon={badge.icon} label={badge.label} />
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Safety */}
            {profile.verified && (
              <View
                style={[
                  styles.safetyCard,
                  { backgroundColor: theme.colors.lime + '15', borderColor: theme.colors.lime + '40' },
                ]}
              >
                <View style={styles.safetyHeader}>
                  <View style={[styles.safetyIcon, { backgroundColor: theme.colors.lime + '25' }]}>
                    <Text style={styles.safetyIconText}>🛡️</Text>
                  </View>
                  <View style={styles.safetyInfo}>
                    <Text style={[styles.safetyTitle, { color: theme.colors.lime }]}>{t('identityVerified')}</Text>
                    <Text style={[styles.safetySubtitle, { color: theme.colors.textSecondary }]}>
                      {t('documentsVerified')}
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </>
        ) : null}

        {/* Menu */}
        <View style={styles.menuSection}>
          <MenuItem
            icon="👤"
            label={t('menu.editProfile')}
            onPress={() => navigation.navigate('EditProfile')}
          />
          <MenuItem
            icon="📁"
            label={t('menu.myDocuments')}
            onPress={() => navigation.navigate('MyDocuments')}
          />
          <MenuItem
            icon="📊"
            label={t('menu.earnings')}
            onPress={() => navigation.navigate('Earnings')}
          />
          <MenuItem
            icon="🔒"
            label={t('menu.settings')}
            onPress={() => navigation.navigate('Settings')}
          />
          <MenuItem
            icon="❓"
            label={t('menu.helpSupport')}
            onPress={() => Alert.alert(t('alerts.supportTitle'), t('alerts.supportMessage'))}
          />
          <MenuItem
            icon="🌍"
            label={`${t('language.title', { ns: 'common' })} (${LANGUAGE_NAMES[i18n.language] ?? LANGUAGE_NAMES.en})`}
            onPress={() => setShowLanguagePicker(true)}
          />
          <MenuItem
            icon="🚪"
            label={t('menu.signOut')}
            onPress={handleSignOut}
            isDanger
            isLoading={isSigningOut}
          />
          <MenuItem
            icon="❌"
            label={t('menu.deleteAccount')}
            onPress={handleDeleteAccount}
            isDanger
            isLoading={isDeleting}
          />
        </View>

        <View style={{ height: 32 }} />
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
              placeholder={t('reauthModal.placeholder')}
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
                <Text style={{ color: theme.colors.textPrimary }}>{t('alerts.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonDanger]}
                onPress={handleConfirmDelete}
                disabled={isDeleting}
              >
                {isDeleting ? <ActivityIndicator color="#fff" /> : <Text style={styles.modalButtonDangerText}>{t('menu.deleteAccount')}</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <LanguagePickerModal visible={showLanguagePicker} onClose={() => setShowLanguagePicker(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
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
    paddingHorizontal: 24,
    paddingVertical: 24,
    marginBottom: 24,
    borderBottomWidth: 1,
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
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
  card: {
    marginHorizontal: 24,
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 24,
  },
  cardTitle: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  vehicleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  vehicleValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  vehiclePlate: {
    fontSize: 14,
    fontWeight: '600',
  },
  vehicleYears: {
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
  menuArrow: {
    fontSize: 16,
  },
});
