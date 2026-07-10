// Thin re-export shim for @companion/shared
// All data-access functions are now centralized in the shared package

// Re-export canonical Supabase client
export { supabase } from '@companion/shared';

// Re-export all types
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
} from '@companion/shared';

// Re-export all auth functions
export {
  signUp,
  signIn,
  signOut,
  getCurrentUser,
} from '@companion/shared';

// Re-export all user functions
export {
  getUserProfile,
  updateUserProfile,
  uploadProfilePicture,
} from '@companion/shared';

// Re-export all preference functions
export {
  getRidePreferences,
  updateRidePreferences,
} from '@companion/shared';

// Re-export all driver functions
export {
  getDriverProfile,
  getDriverProfileByUserId,
  createDriverProfile,
  updateDriverVehicleInfo,
} from '@companion/shared';

// Re-export all ride functions
export {
  searchRides,
  bookRide,
  createRide,
  getDriverRides,
  cancelRide,
} from '@companion/shared';

// Re-export all trip functions
export {
  getUserTrips,
  getDriverTrips,
  rateTrip,
  updateTripStatus,
} from '@companion/shared';

// Re-export all offer functions
export {
  getPassengerOffers,
  getDriverIncomingOffers,
  declineRideOffer,
  cancelRideOffer,
  acceptRideOffer,
} from '@companion/shared';

// Re-export all payment functions
export {
  createPaymentIntent,
  confirmRideOffer,
} from '@companion/shared';

// Re-export all document functions
export {
  uploadDriverDocument,
  getDriverDocuments,
} from '@companion/shared';
