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
import postRideEn from './locales/en/postRide.json';
import postRideFr from './locales/fr/postRide.json';
import postRideEs from './locales/es/postRide.json';
import tripsEn from './locales/en/trips.json';
import tripsFr from './locales/fr/trips.json';
import tripsEs from './locales/es/trips.json';
import myRidesEn from './locales/en/myRides.json';
import myRidesFr from './locales/fr/myRides.json';
import myRidesEs from './locales/es/myRides.json';
import incomingOffersEn from './locales/en/incomingOffers.json';
import incomingOffersFr from './locales/fr/incomingOffers.json';
import incomingOffersEs from './locales/es/incomingOffers.json';
import rideDetailEn from './locales/en/rideDetail.json';
import rideDetailFr from './locales/fr/rideDetail.json';
import rideDetailEs from './locales/es/rideDetail.json';
import ratePassengerEn from './locales/en/ratePassenger.json';
import ratePassengerFr from './locales/fr/ratePassenger.json';
import ratePassengerEs from './locales/es/ratePassenger.json';
import chatEn from './locales/en/chat.json';
import chatFr from './locales/fr/chat.json';
import chatEs from './locales/es/chat.json';
import earningsEn from './locales/en/earnings.json';
import earningsFr from './locales/fr/earnings.json';
import earningsEs from './locales/es/earnings.json';
import myDocumentsEn from './locales/en/myDocuments.json';
import myDocumentsFr from './locales/fr/myDocuments.json';
import myDocumentsEs from './locales/es/myDocuments.json';
import editProfileEn from './locales/en/editProfile.json';
import editProfileFr from './locales/fr/editProfile.json';
import editProfileEs from './locales/es/editProfile.json';
import profileEn from './locales/en/profile.json';
import profileFr from './locales/fr/profile.json';
import profileEs from './locales/es/profile.json';
import verificationEn from './locales/en/verification.json';
import verificationFr from './locales/fr/verification.json';
import verificationEs from './locales/es/verification.json';
import documentUploadEn from './locales/en/documentUpload.json';
import documentUploadFr from './locales/fr/documentUpload.json';
import documentUploadEs from './locales/es/documentUpload.json';
import vehicleInfoEn from './locales/en/vehicleInfo.json';
import vehicleInfoFr from './locales/fr/vehicleInfo.json';
import vehicleInfoEs from './locales/es/vehicleInfo.json';
import navigationEn from './locales/en/navigation.json';
import navigationFr from './locales/fr/navigation.json';
import navigationEs from './locales/es/navigation.json';
import performanceEn from './locales/en/performance.json';
import performanceFr from './locales/fr/performance.json';
import performanceEs from './locales/es/performance.json';
import settingsEn from './locales/en/settings.json';
import settingsFr from './locales/fr/settings.json';
import settingsEs from './locales/es/settings.json';
import appLockEn from './locales/en/appLock.json';
import appLockFr from './locales/fr/appLock.json';
import appLockEs from './locales/es/appLock.json';
import recordingConsentEn from './locales/en/recordingConsent.json';
import recordingConsentFr from './locales/fr/recordingConsent.json';
import recordingConsentEs from './locales/es/recordingConsent.json';

// Namespaces are added here incrementally, screen-batch by screen-batch, as
// each area of the app is translated - see the i18n plan's execution order.
const resources = {
  en: { shared: sharedTranslations.en, common: commonEn, auth: authEn, home: homeEn, postRide: postRideEn, trips: tripsEn, myRides: myRidesEn, incomingOffers: incomingOffersEn, rideDetail: rideDetailEn, ratePassenger: ratePassengerEn, chat: chatEn, earnings: earningsEn, myDocuments: myDocumentsEn, editProfile: editProfileEn, profile: profileEn, verification: verificationEn, documentUpload: documentUploadEn, vehicleInfo: vehicleInfoEn, navigation: navigationEn, performance: performanceEn, settings: settingsEn, appLock: appLockEn, recordingConsent: recordingConsentEn },
  fr: { shared: sharedTranslations.fr, common: commonFr, auth: authFr, home: homeFr, postRide: postRideFr, trips: tripsFr, myRides: myRidesFr, incomingOffers: incomingOffersFr, rideDetail: rideDetailFr, ratePassenger: ratePassengerFr, chat: chatFr, earnings: earningsFr, myDocuments: myDocumentsFr, editProfile: editProfileFr, profile: profileFr, verification: verificationFr, documentUpload: documentUploadFr, vehicleInfo: vehicleInfoFr, navigation: navigationFr, performance: performanceFr, settings: settingsFr, appLock: appLockFr, recordingConsent: recordingConsentFr },
  es: { shared: sharedTranslations.es, common: commonEs, auth: authEs, home: homeEs, postRide: postRideEs, trips: tripsEs, myRides: myRidesEs, incomingOffers: incomingOffersEs, rideDetail: rideDetailEs, ratePassenger: ratePassengerEs, chat: chatEs, earnings: earningsEs, myDocuments: myDocumentsEs, editProfile: editProfileEs, profile: profileEs, verification: verificationEs, documentUpload: documentUploadEs, vehicleInfo: vehicleInfoEs, navigation: navigationEs, performance: performanceEs, settings: settingsEs, appLock: appLockEs, recordingConsent: recordingConsentEs },
} as const;

let initPromise: Promise<void> | null = null;

// Call once from the app's entry-file bootstrap useEffect (alongside
// restoreSession(), same pattern as configureAuthStorage() - see
// apps/driver/app/index.tsx). Safe to call more than once; only the first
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
