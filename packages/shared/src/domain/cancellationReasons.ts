// Presented in a required reason-picker before any cancellation (driver or
// passenger) - matches Uber/Lyft's mandatory cancellation-reason UX. Kept
// here (not duplicated per-app) so the two apps' lists can't drift.
// "Other" requires the user to type a short explanation - the UI enforces
// this, not this list itself.
//
// `code` is persisted verbatim into Postgres' trips.cancellation_reason /
// rides' equivalent column and read back raw by the (English-only) admin
// panel - it must stay byte-identical to what these lists have always sent,
// regardless of the user's display language. `i18nKey` is display-only, a
// path into the "shared" i18next namespace (see domain/i18n/index.ts).

export interface CancellationReason {
  code: string;
  i18nKey: string;
}

export const OTHER_CANCELLATION_REASON = 'Other';

export const PASSENGER_CANCELLATION_REASONS: CancellationReason[] = [
  { code: 'Change of plans', i18nKey: 'cancellationReasons.passenger.changeOfPlans' },
  { code: 'Found a better price or alternative', i18nKey: 'cancellationReasons.passenger.betterPrice' },
  { code: 'Departure time no longer works for me', i18nKey: 'cancellationReasons.passenger.departureTime' },
  { code: 'Driver was unresponsive', i18nKey: 'cancellationReasons.passenger.driverUnresponsive' },
  { code: 'Booked by mistake', i18nKey: 'cancellationReasons.passenger.bookedByMistake' },
  { code: 'Safety or comfort concern', i18nKey: 'cancellationReasons.passenger.safetyConcern' },
  { code: OTHER_CANCELLATION_REASON, i18nKey: 'cancellationReasons.other' },
];

export const DRIVER_CANCELLATION_REASONS: CancellationReason[] = [
  { code: 'Vehicle issue (breakdown or maintenance)', i18nKey: 'cancellationReasons.driver.vehicleIssue' },
  { code: 'Personal emergency', i18nKey: 'cancellationReasons.driver.personalEmergency' },
  { code: 'Passenger was unresponsive', i18nKey: 'cancellationReasons.driver.passengerUnresponsive' },
  { code: 'Route or schedule conflict', i18nKey: 'cancellationReasons.driver.routeConflict' },
  { code: 'Safety or comfort concern', i18nKey: 'cancellationReasons.driver.safetyConcern' },
  { code: OTHER_CANCELLATION_REASON, i18nKey: 'cancellationReasons.other' },
];
