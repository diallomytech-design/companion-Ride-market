import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { signUp as supabaseSignUp, signIn as supabaseSignIn, signOut as supabaseSignOut, getCurrentUser, getUserProfile, getDriverProfileWithDocuments, supabase } from '@companion/shared';
import { computeVerificationStatus } from '../utils/verificationStatus';

export type VerificationStatus = 'no_profile' | 'documents_pending' | 'under_review' | 'rejected' | 'verified';

export interface SessionState {
  // User data
  phone: string | null;
  email: string | null;
  userId: string | null;
  firstName: string | null;
  lastName: string | null;
  avatarUri: string | null;

  // Driver data
  driverId: string | null;
  verificationStatus: VerificationStatus;
  rejectionReason: string | null;

  // Auth tokens
  token: string | null;
  refreshToken: string | null;

  // Onboarding
  hasCompletedOnboarding: boolean;

  // Loading state
  isRestoring: boolean;

  // App lock (Face ID/Touch ID/passcode gate) - appLockEnabled is the
  // persisted user preference, isLocked is the current in-memory gate state
  // toggled by useAppLockGate() on background/foreground transitions.
  appLockEnabled: boolean;
  isLocked: boolean;

  // Actions
  setSession: (data: Partial<SessionState>) => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, firstName: string, lastName: string, phone?: string) => Promise<void>;
  signOut: () => Promise<void>;
  restoreSession: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
  setAppLockEnabled: (enabled: boolean) => Promise<void>;
  lock: () => void;
  unlock: () => void;

  // Computed
  isAuthenticated: () => boolean;
}

const STORAGE_KEYS = {
  TOKEN: 'companion_driver_token',
  REFRESH_TOKEN: 'companion_driver_refreshToken',
  USER_ID: 'companion_driver_userId',
  PHONE: 'companion_driver_phone',
  EMAIL: 'companion_driver_email',
  FIRST_NAME: 'companion_driver_firstName',
  LAST_NAME: 'companion_driver_lastName',
  AVATAR_URI: 'companion_driver_avatarUri',
  HAS_COMPLETED_ONBOARDING: 'companion_driver_hasCompletedOnboarding',
  APP_LOCK_ENABLED: 'companion_driver_appLockEnabled',
};

export const useSessionStore = create<SessionState>((set, get) => ({
  phone: null,
  email: null,
  userId: null,
  firstName: null,
  lastName: null,
  avatarUri: null,
  driverId: null,
  verificationStatus: 'no_profile',
  rejectionReason: null,
  token: null,
  refreshToken: null,
  hasCompletedOnboarding: false,
  isRestoring: true,
  appLockEnabled: false,
  isLocked: false,

  setSession: (data) => set(data),

  signUp: async (email: string, password: string, firstName: string, lastName: string, phone?: string) => {
    try {
      const { data, error } = await supabaseSignUp(email, password, firstName, lastName, phone || '');
      if (error) throw error;
      if (!data) throw new Error('No data returned from sign up');

      const { user, session } = data;
      if (!user || !session) throw new Error('No user or session returned');

      await SecureStore.setItemAsync(STORAGE_KEYS.TOKEN, session.access_token);
      await SecureStore.setItemAsync(STORAGE_KEYS.REFRESH_TOKEN, session.refresh_token || '');
      await SecureStore.setItemAsync(STORAGE_KEYS.USER_ID, user.id);
      await SecureStore.setItemAsync(STORAGE_KEYS.EMAIL, user.email || '');
      if (phone) await SecureStore.setItemAsync(STORAGE_KEYS.PHONE, phone);
      if (firstName) await SecureStore.setItemAsync(STORAGE_KEYS.FIRST_NAME, firstName);
      if (lastName) await SecureStore.setItemAsync(STORAGE_KEYS.LAST_NAME, lastName);

      set({
        email: user.email || null,
        userId: user.id,
        token: session.access_token,
        refreshToken: session.refresh_token || '',
        phone: phone || null,
        firstName: firstName || null,
        lastName: lastName || null,
        verificationStatus: 'no_profile',
      });
    } catch (error) {
      console.error('Failed to sign up:', error);
      throw error;
    }
  },

  signIn: async (email: string, password: string) => {
    try {
      const { data, error } = await supabaseSignIn(email, password);
      if (error) throw error;
      if (!data) throw new Error('No data returned from sign in');

      const { user, session } = data;
      if (!user || !session) throw new Error('No user or session returned');

      await SecureStore.setItemAsync(STORAGE_KEYS.TOKEN, session.access_token);
      await SecureStore.setItemAsync(STORAGE_KEYS.REFRESH_TOKEN, session.refresh_token || '');
      await SecureStore.setItemAsync(STORAGE_KEYS.USER_ID, user.id);
      await SecureStore.setItemAsync(STORAGE_KEYS.PHONE, user.phone || email);

      const firstName = user.user_metadata?.first_name || '';
      const lastName = user.user_metadata?.last_name || '';

      if (firstName) await SecureStore.setItemAsync(STORAGE_KEYS.FIRST_NAME, firstName);
      if (lastName) await SecureStore.setItemAsync(STORAGE_KEYS.LAST_NAME, lastName);

      // Fetch driver profile + documents in a single round trip (they were
      // previously two sequential calls)
      const driverProfile = await getDriverProfileWithDocuments(user.id);
      let verificationStatus: VerificationStatus = 'no_profile';

      if (driverProfile.data) {
        verificationStatus = computeVerificationStatus(driverProfile.data.verified, driverProfile.documents);
      }

      set({
        phone: user.phone || email,
        userId: user.id,
        token: session.access_token,
        refreshToken: session.refresh_token || '',
        email: user.email || null,
        firstName: firstName || null,
        lastName: lastName || null,
        driverId: driverProfile.data?.id || null,
        verificationStatus,
      });
    } catch (error) {
      console.error('Failed to sign in:', error);
      throw error;
    }
  },

  signOut: async () => {
    try {
      const { error } = await supabaseSignOut();
      if (error) throw error;

      await Promise.all([
        SecureStore.deleteItemAsync(STORAGE_KEYS.TOKEN),
        SecureStore.deleteItemAsync(STORAGE_KEYS.REFRESH_TOKEN),
        SecureStore.deleteItemAsync(STORAGE_KEYS.USER_ID),
        SecureStore.deleteItemAsync(STORAGE_KEYS.PHONE),
        SecureStore.deleteItemAsync(STORAGE_KEYS.EMAIL),
        SecureStore.deleteItemAsync(STORAGE_KEYS.FIRST_NAME),
        SecureStore.deleteItemAsync(STORAGE_KEYS.LAST_NAME),
        SecureStore.deleteItemAsync(STORAGE_KEYS.AVATAR_URI),
        SecureStore.deleteItemAsync(STORAGE_KEYS.HAS_COMPLETED_ONBOARDING),
      ]);

      set({
        phone: null,
        email: null,
        userId: null,
        firstName: null,
        lastName: null,
        avatarUri: null,
        driverId: null,
        verificationStatus: 'no_profile',
        rejectionReason: null,
        token: null,
        refreshToken: null,
        hasCompletedOnboarding: false,
      });
    } catch (error) {
      console.error('Failed to sign out:', error);
      throw error;
    }
  },

  restoreSession: async () => {
    try {
      // Get stored tokens FIRST
      const [token, refreshToken] = await Promise.all([
        SecureStore.getItemAsync(STORAGE_KEYS.TOKEN),
        SecureStore.getItemAsync(STORAGE_KEYS.REFRESH_TOKEN),
      ]);

      // Restore session to Supabase client BEFORE calling getUser
      if (token && refreshToken) {
        const { error: setSessionError } = await supabase.auth.setSession({
          access_token: token,
          refresh_token: refreshToken,
        });
        if (!setSessionError) {
          console.log('[SESSION] Restored session to Supabase client');
        } else {
          console.warn('[SESSION] Failed to restore session:', setSessionError);
        }
      }

      // NOW call getCurrentUser with restored session
      const { user, error } = await getCurrentUser();

      if (error || !user) {
        console.log('No active session after restore');
        set({ isRestoring: false });
        return;
      }

      // Driver profile+documents don't depend on the SecureStore reads or
      // getUserProfile below, so fetch everything in one parallel batch
      // instead of waiting for this Promise.all to finish first.
      const [phone, email, firstName, lastName, hasCompletedOnboarding, appLockEnabled, profileData, driverProfile] = await Promise.all([
        SecureStore.getItemAsync(STORAGE_KEYS.PHONE),
        SecureStore.getItemAsync(STORAGE_KEYS.EMAIL),
        SecureStore.getItemAsync(STORAGE_KEYS.FIRST_NAME),
        SecureStore.getItemAsync(STORAGE_KEYS.LAST_NAME),
        SecureStore.getItemAsync(STORAGE_KEYS.HAS_COMPLETED_ONBOARDING),
        SecureStore.getItemAsync(STORAGE_KEYS.APP_LOCK_ENABLED),
        getUserProfile(user.id),
        getDriverProfileWithDocuments(user.id),
      ]);

      const avatarUri = profileData.data?.avatar_url || null;
      const isAppLockEnabled = appLockEnabled === 'true';

      let verificationStatus: VerificationStatus = 'no_profile';
      if (driverProfile.data) {
        verificationStatus = computeVerificationStatus(driverProfile.data.verified, driverProfile.documents);
      }

      set({
        token: token || '',
        refreshToken: refreshToken || '',
        userId: user.id,
        phone: phone || user.phone || null,
        email: email || user.email || null,
        firstName: firstName || user.user_metadata?.first_name || null,
        lastName: lastName || user.user_metadata?.last_name || null,
        avatarUri: avatarUri,
        driverId: driverProfile.data?.id || null,
        verificationStatus,
        hasCompletedOnboarding: hasCompletedOnboarding === 'true',
        appLockEnabled: isAppLockEnabled,
        // Cold launch with app lock on should start locked - the gate hook's
        // foreground/background listener only fires on subsequent
        // transitions, not on initial mount.
        isLocked: isAppLockEnabled,
        isRestoring: false,
      });
    } catch (error) {
      console.error('Failed to restore session:', error);
      set({ isRestoring: false });
    }
  },

  completeOnboarding: async () => {
    try {
      await SecureStore.setItemAsync(STORAGE_KEYS.HAS_COMPLETED_ONBOARDING, 'true');
      set({ hasCompletedOnboarding: true });
    } catch (error) {
      console.error('Failed to complete onboarding:', error);
      throw error;
    }
  },

  setAppLockEnabled: async (enabled: boolean) => {
    await SecureStore.setItemAsync(STORAGE_KEYS.APP_LOCK_ENABLED, enabled ? 'true' : 'false');
    set({ appLockEnabled: enabled });
  },

  lock: () => set({ isLocked: true }),
  unlock: () => set({ isLocked: false }),

  isAuthenticated: () => {
    const state = get();
    return !!(state.userId && state.token);
  },
}));
