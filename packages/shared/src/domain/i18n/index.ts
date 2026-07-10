import cancellationReasonsEn from './cancellationReasons.en.json';
import cancellationReasonsFr from './cancellationReasons.fr.json';
import cancellationReasonsEs from './cancellationReasons.es.json';
import tripStatusEn from './tripStatus.en.json';
import tripStatusFr from './tripStatus.fr.json';
import tripStatusEs from './tripStatus.es.json';
import errorsEn from './errors.en.json';
import errorsFr from './errors.fr.json';
import errorsEs from './errors.es.json';
import amenitiesEn from './amenities.en.json';
import amenitiesFr from './amenities.fr.json';
import amenitiesEs from './amenities.es.json';

// Translations for the small set of client-side strings that live in
// packages/shared (not tied to any one app's screens): cancellation reason
// picker labels, trip/offer status labels, and the fallback text used when
// an Edge Function's error response can't be parsed as JSON. Merged as-is
// into each app's i18next instance under the "shared" namespace - see
// apps/{driver,passenger}/src/i18n/index.ts.
export const sharedTranslations = {
  en: { ...cancellationReasonsEn, ...tripStatusEn, ...errorsEn, ...amenitiesEn },
  fr: { ...cancellationReasonsFr, ...tripStatusFr, ...errorsFr, ...amenitiesFr },
  es: { ...cancellationReasonsEs, ...tripStatusEs, ...errorsEs, ...amenitiesEs },
};

export type SharedLocale = keyof typeof sharedTranslations;
