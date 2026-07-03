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

// Auth functions
export {
  signUp,
  signIn,
  signOut,
  getCurrentUser,
} from './supabase/auth';

// User functions
export {
  getUserProfile,
  updateUserProfile,
  uploadProfilePicture,
} from './supabase/users';

// Preferences functions
export {
  getRidePreferences,
  updateRidePreferences,
} from './supabase/preferences';

// Driver functions
export {
  getDriverProfile,
  getDriverProfileByUserId,
  createDriverProfile,
  updateDriverVehicleInfo,
} from './supabase/drivers';

// Rides functions
export {
  searchRides,
  bookRide,
  createRide,
  getDriverRides,
  cancelRide,
} from './supabase/rides';

// Trips functions
export {
  getUserTrips,
  getDriverTrips,
  rateTrip,
  updateTripStatus,
} from './supabase/trips';

// Offers functions
export {
  createRideOffer,
  getPassengerOffers,
  getDriverIncomingOffers,
  declineRideOffer,
  cancelRideOffer,
  acceptRideOffer,
} from './supabase/offers';

// Document functions
export {
  uploadDriverDocument,
  getDriverDocuments,
} from './supabase/documents';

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
