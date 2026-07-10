import * as SecureStore from 'expo-secure-store';
import * as Localization from 'expo-localization';

const LANGUAGE_STORAGE_KEY = 'companion_language_override';

export const SUPPORTED_LANGUAGES = ['en', 'fr', 'es'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

function isSupportedLanguage(value: string | null | undefined): value is SupportedLanguage {
  return !!value && (SUPPORTED_LANGUAGES as readonly string[]).includes(value);
}

// Only ever set once, right after a first-launch auto-detect (see
// resolveInitialLanguage), or when the user picks a language manually in
// Settings. Never re-derived from the device locale afterward, so an OS
// language change can't silently override what the user actually chose.
async function getStoredLanguage(): Promise<SupportedLanguage | null> {
  const stored = await SecureStore.getItemAsync(LANGUAGE_STORAGE_KEY);
  return isSupportedLanguage(stored) ? stored : null;
}

async function setStoredLanguage(language: SupportedLanguage): Promise<void> {
  await SecureStore.setItemAsync(LANGUAGE_STORAGE_KEY, language);
}

function detectDeviceLanguage(): SupportedLanguage {
  const tag = Localization.getLocales()[0]?.languageCode;
  return isSupportedLanguage(tag) ? tag : 'en';
}

// Called once from initI18n() at app startup: returns the user's stored
// override if one exists, otherwise detects + persists the device language
// so this same first-launch detection never runs again.
export async function resolveInitialLanguage(): Promise<SupportedLanguage> {
  const stored = await getStoredLanguage();
  if (stored) return stored;
  const detected = detectDeviceLanguage();
  await setStoredLanguage(detected);
  return detected;
}

export async function persistLanguageChoice(language: SupportedLanguage): Promise<void> {
  await setStoredLanguage(language);
}
