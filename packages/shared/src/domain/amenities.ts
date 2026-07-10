// Selected by the driver when posting a ride (AmenitiesSelector) and stored
// verbatim in Postgres' rides.amenities text[] column. The passenger search
// screen both displays these back and filters rides by matching a passenger's
// selected filter chips against this same array - so `code` must stay
// byte-identical between the two apps and over time, regardless of either
// user's display language. `i18nKey` is display-only, a path into the
// "shared" i18next namespace (see domain/i18n/index.ts).

export interface Amenity {
  code: string;
  i18nKey: string;
  icon: string;
}

export const AMENITY_OPTIONS: Amenity[] = [
  { code: 'AC', i18nKey: 'amenities.ac', icon: '❄️' },
  { code: 'Charger', i18nKey: 'amenities.charger', icon: '🔌' },
  { code: 'Music OK', i18nKey: 'amenities.musicOk', icon: '🎵' },
  { code: 'Luggage', i18nKey: 'amenities.luggage', icon: '🧳' },
  { code: 'Quiet ride', i18nKey: 'amenities.quietRide', icon: '🤐' },
  { code: 'No smoking', i18nKey: 'amenities.noSmoking', icon: '🚭' },
  { code: 'Pets OK', i18nKey: 'amenities.petsOk', icon: '🐾' },
];
