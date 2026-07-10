import { SUPPORTED_CITIES } from './supportedCities';

// Client-side mirror of trip_requires_recording_consent() in
// 20240731000001_trip_recording_safety.sql - kept in sync manually since
// Postgres can't import a TS module. Used for immediate UI feedback (e.g.
// showing the right consent copy before the trip is even created); the
// database's own computation at trip-creation time (stored on
// trips.recording_consent_required) is the actual source of truth enforced
// server-side, not this.
//
// LEGAL NOTE: Pennsylvania requires all-party consent to record a
// conversation (18 Pa.C.S. Sec 5703); New York and New Jersey only require
// one party's consent. This is a best-effort technical implementation of
// that split, not legal advice - see the migration's header comment.

// Returns the state for a location string IF it exactly matches (case-
// insensitively) one of the known "<city>, <ST>" combinations this app
// operates in. Does not attempt to parse arbitrary/free-typed text - a
// non-match returns null rather than guessing.
export function resolveKnownCityState(locationText: string): 'PA' | 'NY' | 'NJ' | null {
  const trimmed = locationText.trim().toLowerCase();
  const match = SUPPORTED_CITIES.find(
    (c) => trimmed === `${c.city.toLowerCase()}, ${c.state.toLowerCase()}`
  );
  return match?.state ?? null;
}

export function tripRequiresBlockingConsent(
  fromLocation: string,
  toLocation: string
): { required: boolean; method: 'supported_city_match' | 'unparseable_fallback' } {
  const fromState = resolveKnownCityState(fromLocation);
  const toState = resolveKnownCityState(toLocation);
  if (fromState === null || toState === null) {
    // Fail closed: can't confidently tell whether PA is involved, so treat
    // it as PA-involved rather than guess.
    return { required: true, method: 'unparseable_fallback' };
  }
  return { required: fromState === 'PA' || toState === 'PA', method: 'supported_city_match' };
}
