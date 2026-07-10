import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { sharedTranslations } from '@companion/shared';
import { resolveInitialLanguage, persistLanguageChoice, SupportedLanguage } from './languagePreference';

import commonEn from './locales/en/common.json';
import commonFr from './locales/fr/common.json';
import commonEs from './locales/es/common.json';
import authEn from './locales/en/auth.json';
import authFr from './locales/fr/auth.json';
import authEs from './locales/es/auth.json';
import homeEn from './locales/en/home.json';
import homeFr from './locales/fr/home.json';
import homeEs from './locales/es/home.json';
import searchEn from './locales/en/search.json';
import searchFr from './locales/fr/search.json';
import searchEs from './locales/es/search.json';
import searchResultsEn from './locales/en/searchResults.json';
import searchResultsFr from './locales/fr/searchResults.json';
import searchResultsEs from './locales/es/searchResults.json';
import paymentConfirmationEn from './locales/en/paymentConfirmation.json';
import paymentConfirmationFr from './locales/fr/paymentConfirmation.json';
import paymentConfirmationEs from './locales/es/paymentConfirmation.json';
import tripsEn from './locales/en/trips.json';
import tripsFr from './locales/fr/trips.json';
import tripsEs from './locales/es/trips.json';
import ratingEn from './locales/en/rating.json';
import ratingFr from './locales/fr/rating.json';
import ratingEs from './locales/es/rating.json';
import tripDetailEn from './locales/en/tripDetail.json';
import tripDetailFr from './locales/fr/tripDetail.json';
import tripDetailEs from './locales/es/tripDetail.json';
import liveTrackingEn from './locales/en/liveTracking.json';
import liveTrackingFr from './locales/fr/liveTracking.json';
import liveTrackingEs from './locales/es/liveTracking.json';
import rideReceiptEn from './locales/en/rideReceipt.json';
import rideReceiptFr from './locales/fr/rideReceipt.json';
import rideReceiptEs from './locales/es/rideReceipt.json';
import chatEn from './locales/en/chat.json';
import chatFr from './locales/fr/chat.json';
import chatEs from './locales/es/chat.json';
import paymentsEn from './locales/en/payments.json';
import paymentsFr from './locales/fr/payments.json';
import paymentsEs from './locales/es/payments.json';
import profileEditEn from './locales/en/profileEdit.json';
import profileEditFr from './locales/fr/profileEdit.json';
import profileEditEs from './locales/es/profileEdit.json';
import promoCodesEn from './locales/en/promoCodes.json';
import promoCodesFr from './locales/fr/promoCodes.json';
import promoCodesEs from './locales/es/promoCodes.json';
import tripAnalyticsEn from './locales/en/tripAnalytics.json';
import tripAnalyticsFr from './locales/fr/tripAnalytics.json';
import tripAnalyticsEs from './locales/es/tripAnalytics.json';
import savedPlacesEn from './locales/en/savedPlaces.json';
import savedPlacesFr from './locales/fr/savedPlaces.json';
import savedPlacesEs from './locales/es/savedPlaces.json';
import profileEn from './locales/en/profile.json';
import profileFr from './locales/fr/profile.json';
import profileEs from './locales/es/profile.json';
import emergencyContactsEn from './locales/en/emergencyContacts.json';
import emergencyContactsFr from './locales/fr/emergencyContacts.json';
import emergencyContactsEs from './locales/es/emergencyContacts.json';
import referralEn from './locales/en/referral.json';
import referralFr from './locales/fr/referral.json';
import referralEs from './locales/es/referral.json';
import settingsEn from './locales/en/settings.json';
import settingsFr from './locales/fr/settings.json';
import settingsEs from './locales/es/settings.json';
import onboardingEn from './locales/en/onboarding.json';
import onboardingFr from './locales/fr/onboarding.json';
import onboardingEs from './locales/es/onboarding.json';
import ridePreferencesEn from './locales/en/ridePreferences.json';
import ridePreferencesFr from './locales/fr/ridePreferences.json';
import ridePreferencesEs from './locales/es/ridePreferences.json';
import driverProfileEn from './locales/en/driverProfile.json';
import driverProfileFr from './locales/fr/driverProfile.json';
import driverProfileEs from './locales/es/driverProfile.json';
import notificationsEn from './locales/en/notifications.json';
import notificationsFr from './locales/fr/notifications.json';
import notificationsEs from './locales/es/notifications.json';
import safetyEn from './locales/en/safety.json';
import safetyFr from './locales/fr/safety.json';
import safetyEs from './locales/es/safety.json';
import walletEn from './locales/en/wallet.json';
import walletFr from './locales/fr/wallet.json';
import walletEs from './locales/es/wallet.json';
import navigationEn from './locales/en/navigation.json';
import navigationFr from './locales/fr/navigation.json';
import navigationEs from './locales/es/navigation.json';
import requestRideEn from './locales/en/requestRide.json';
import requestRideFr from './locales/fr/requestRide.json';
import requestRideEs from './locales/es/requestRide.json';
import appLockEn from './locales/en/appLock.json';
import appLockFr from './locales/fr/appLock.json';
import appLockEs from './locales/es/appLock.json';
import recordingConsentEn from './locales/en/recordingConsent.json';
import recordingConsentFr from './locales/fr/recordingConsent.json';
import recordingConsentEs from './locales/es/recordingConsent.json';
import audioRecordingInfoEn from './locales/en/audioRecordingInfo.json';
import audioRecordingInfoFr from './locales/fr/audioRecordingInfo.json';
import audioRecordingInfoEs from './locales/es/audioRecordingInfo.json';

// Namespaces are added here incrementally, screen-batch by screen-batch, as
// each area of the app is translated - see the i18n plan's execution order.
const resources = {
  en: { shared: sharedTranslations.en, common: commonEn, auth: authEn, home: homeEn, search: searchEn, searchResults: searchResultsEn, paymentConfirmation: paymentConfirmationEn, trips: tripsEn, rating: ratingEn, tripDetail: tripDetailEn, liveTracking: liveTrackingEn, rideReceipt: rideReceiptEn, chat: chatEn, payments: paymentsEn, profileEdit: profileEditEn, promoCodes: promoCodesEn, tripAnalytics: tripAnalyticsEn, savedPlaces: savedPlacesEn, profile: profileEn, emergencyContacts: emergencyContactsEn, referral: referralEn, settings: settingsEn, onboarding: onboardingEn, ridePreferences: ridePreferencesEn, driverProfile: driverProfileEn, notifications: notificationsEn, safety: safetyEn, wallet: walletEn, navigation: navigationEn, requestRide: requestRideEn, appLock: appLockEn, recordingConsent: recordingConsentEn, audioRecordingInfo: audioRecordingInfoEn },
  fr: { shared: sharedTranslations.fr, common: commonFr, auth: authFr, home: homeFr, search: searchFr, searchResults: searchResultsFr, paymentConfirmation: paymentConfirmationFr, trips: tripsFr, rating: ratingFr, tripDetail: tripDetailFr, liveTracking: liveTrackingFr, rideReceipt: rideReceiptFr, chat: chatFr, payments: paymentsFr, profileEdit: profileEditFr, promoCodes: promoCodesFr, tripAnalytics: tripAnalyticsFr, savedPlaces: savedPlacesFr, profile: profileFr, emergencyContacts: emergencyContactsFr, referral: referralFr, settings: settingsFr, onboarding: onboardingFr, ridePreferences: ridePreferencesFr, driverProfile: driverProfileFr, notifications: notificationsFr, safety: safetyFr, wallet: walletFr, navigation: navigationFr, requestRide: requestRideFr, appLock: appLockFr, recordingConsent: recordingConsentFr, audioRecordingInfo: audioRecordingInfoFr },
  es: { shared: sharedTranslations.es, common: commonEs, auth: authEs, home: homeEs, search: searchEs, searchResults: searchResultsEs, paymentConfirmation: paymentConfirmationEs, trips: tripsEs, rating: ratingEs, tripDetail: tripDetailEs, liveTracking: liveTrackingEs, rideReceipt: rideReceiptEs, chat: chatEs, payments: paymentsEs, profileEdit: profileEditEs, promoCodes: promoCodesEs, tripAnalytics: tripAnalyticsEs, savedPlaces: savedPlacesEs, profile: profileEs, emergencyContacts: emergencyContactsEs, referral: referralEs, settings: settingsEs, onboarding: onboardingEs, ridePreferences: ridePreferencesEs, driverProfile: driverProfileEs, notifications: notificationsEs, safety: safetyEs, wallet: walletEs, navigation: navigationEs, requestRide: requestRideEs, appLock: appLockEs, recordingConsent: recordingConsentEs, audioRecordingInfo: audioRecordingInfoEs },
} as const;

let initPromise: Promise<void> | null = null;

// Call once from the app's entry-file bootstrap useEffect (alongside
// restoreSession(), same pattern as configureAuthStorage() - see
// apps/passenger/src/App.tsx). Safe to call more than once; only the first
// call does real work.
export function initI18n(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      const language = await resolveInitialLanguage();
      await i18n.use(initReactI18next).init({
        resources,
        lng: language,
        fallbackLng: 'en',
        ns: Object.keys(resources.en),
        defaultNS: 'common',
        interpolation: { escapeValue: false },
        react: { useSuspense: false },
      });
    })();
  }
  return initPromise;
}

export async function changeAppLanguage(language: SupportedLanguage): Promise<void> {
  await i18n.changeLanguage(language);
  await persistLanguageChoice(language);
}

// Resolves a thrown Error's `message` for display. Shared-package functions
// (see packages/shared/src/supabase/{trips,rides,messages,...}.ts) throw
// with either a raw server-provided English string (extractFunctionErrorMessage's
// primary path - out of scope for translation, see the i18n plan's Context)
// or, when that parse fails, one of the "errors.*" keys in the shared i18n
// namespace. This looks up the latter and passes the former through
// untouched, since an unrecognized key is returned as-is by defaultValue.
export function translateErrorMessage(message: string): string {
  return i18n.t(message, { ns: 'shared', defaultValue: message });
}

export { SUPPORTED_LANGUAGES, type SupportedLanguage } from './languagePreference';
export default i18n;
