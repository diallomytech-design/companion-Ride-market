// Supabase client and types
export { supabase } from './supabase/client';
export type {
  User,
  Driver,
  Ride,
  Trip,
  RideOffer,
  RidePreferences,
  DriverReview,
  DriverDocument,
  Admin,
  TripStatus,
  RideOfferStatus,
  RideStatus,
  DocumentType,
  DocumentStatus,
} from './supabase/types';

// Fare utilities
export {
  calculateFarePerSeat,
  calculateBaseFare,
  formatCurrency,
  formatDuration,
  formatDistance,
} from './domain/fare';

// Trip/Offer status helpers
export {
  TRIP_STATUS_LABELS,
  OFFER_STATUS_LABELS,
  getTripStatusColor,
  getOfferStatusColor,
  isTripsEditable,
  canTransitionTrip,
  canOfferBeAccepted,
  canOfferBeDeclined,
} from './domain/tripStatus';
