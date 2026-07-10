// Launch markets: the app currently only operates in these three states.
// Used to power the origin/destination autocomplete on both the driver's
// Post a Ride screen and the passenger's search/request-a-ride screens -
// single shared list so both sides pick from identical place names instead
// of two lists that can silently drift apart.
export interface SupportedCity {
  city: string;
  state: 'PA' | 'NY' | 'NJ';
}

export const SUPPORTED_CITIES: SupportedCity[] = [
  // Pennsylvania
  { city: 'Philadelphia', state: 'PA' },
  { city: 'Pittsburgh', state: 'PA' },
  { city: 'Allentown', state: 'PA' },
  { city: 'Erie', state: 'PA' },
  { city: 'Reading', state: 'PA' },
  { city: 'Scranton', state: 'PA' },
  { city: 'Bethlehem', state: 'PA' },
  { city: 'Lancaster', state: 'PA' },

  // New York
  { city: 'New York City', state: 'NY' },
  { city: 'Buffalo', state: 'NY' },
  { city: 'Rochester', state: 'NY' },
  { city: 'Albany', state: 'NY' },
  { city: 'Syracuse', state: 'NY' },
  { city: 'Yonkers', state: 'NY' },
  { city: 'New Rochelle', state: 'NY' },
  { city: 'Schenectady', state: 'NY' },

  // New Jersey
  { city: 'Newark', state: 'NJ' },
  { city: 'Jersey City', state: 'NJ' },
  { city: 'Paterson', state: 'NJ' },
  { city: 'Elizabeth', state: 'NJ' },
  { city: 'Trenton', state: 'NJ' },
  { city: 'Camden', state: 'NJ' },
  { city: 'Atlantic City', state: 'NJ' },
  { city: 'New Brunswick', state: 'NJ' },
];

export function searchSupportedCities(query: string, limit = 5): SupportedCity[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return [];
  return SUPPORTED_CITIES.filter((c) => c.city.toLowerCase().includes(trimmed)).slice(0, limit);
}
