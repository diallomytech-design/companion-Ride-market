// Supabase client and types
export { supabase, configureAuthStorage } from './supabase/client';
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
  Message,
  Payment,
  Payout,
  TripStatus,
  RideOfferStatus,
  RideStatus,
  DocumentType,
  DocumentStatus,
  PaymentStatus,
  PayoutStatus,
  PayoutStatusResponse,
  Promotion,
  PromotionType,
  PromotionDiscountKind,
  PromotionAudience,
  PromotionStatus,
  PromoValidationResult,
} from './supabase/types';

// Auth functions
export {
  signUp,
  signIn,
  signOut,
  getCurrentUser,
  deleteAccount,
} from './supabase/auth';

// User functions
export {
  getUserProfile,
  updateUserProfile,
  uploadProfilePicture,
  updatePushToken,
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
  getDriverProfileWithDocuments,
  createDriverProfile,
  updateDriverVehicleInfo,
} from './supabase/drivers';

// Rides functions
export {
  searchRides,
  getUpcomingRides,
  getRideById,
  getRideForBooking,
  bookRide,
  createRide,
  getDriverRides,
  cancelRide,
} from './supabase/rides';

// Trips functions
export {
  getUserTrips,
  getTripById,
  getCompletedTripCount,
  getDriverTrips,
  getTripsForRide,
  rateTrip,
  updateTripStatus,
  cancelTrip,
  getCancellationPolicy,
  previewTripCancellation,
  hideTrip,
} from './supabase/trips';
export type { CancelTripResult } from './supabase/trips';

// Offers functions
export {
  getPassengerOffers,
  getDriverIncomingOffers,
  declineRideOffer,
  cancelRideOffer,
  acceptRideOffer,
} from './supabase/offers';

// Ride request functions (passenger "waitlist" — see ride_requests table)
export {
  createRideRequest,
  getMyRideRequests,
  cancelRideRequest,
  getOpenRideRequests,
  fulfillRideRequest,
} from './supabase/rideRequests';
export type { RideRequest, OpenRideRequest, CreateRideRequestInput } from './supabase/rideRequests';

// Trip audio safety recording functions (see
// 20240731000001_trip_recording_safety.sql for the consent/retention model)
export {
  getTripRecordingConsentStatus,
  respondToRecordingConsent,
  uploadTripRecordingSegment,
  fileTripSafetyReport,
} from './supabase/recordings';
export type { TripRecordingConsentStatus } from './supabase/recordings';
export {
  resolveKnownCityState,
  tripRequiresBlockingConsent,
} from './domain/tripRecordingConsent';

// Payment functions
export {
  createPaymentIntent,
  confirmRideOffer,
} from './supabase/payments';

// Payout functions
export {
  getPayoutStatus,
  startPayoutOnboarding,
  requestPayout,
} from './supabase/payouts';

// Document functions
export {
  uploadDriverDocument,
  getDriverDocuments,
} from './supabase/documents';

// Messaging functions
export {
  sendMessage,
  getMessages,
  getConversations,
  getTripParticipantProfile,
  markMessagesRead,
} from './supabase/messages';

// Demand / analytics functions
export { getCityDemand } from './supabase/demand';
export type { CityDemand } from './supabase/demand';
export { CITY_CENTROIDS } from './domain/cityCentroids';

// Launch-market city autocomplete (driver Post a Ride + passenger search/
// request-a-ride screens all pick from this single list)
export { SUPPORTED_CITIES, searchSupportedCities } from './domain/supportedCities';
export type { SupportedCity } from './domain/supportedCities';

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
  TRIP_STATUS_I18N_KEYS,
  OFFER_STATUS_I18N_KEYS,
  getTripStatusColor,
  getOfferStatusColor,
  isTripsEditable,
  canTransitionTrip,
  canOfferBeAccepted,
  canOfferBeDeclined,
} from './domain/tripStatus';

// Cancellation reasons (required picker before cancelling, driver + passenger)
export type { CancellationReason } from './domain/cancellationReasons';
export {
  OTHER_CANCELLATION_REASON,
  PASSENGER_CANCELLATION_REASONS,
  DRIVER_CANCELLATION_REASONS,
} from './domain/cancellationReasons';

// Ride amenities (posted by driver, filtered/displayed by passenger)
export type { Amenity } from './domain/amenities';
export { AMENITY_OPTIONS } from './domain/amenities';

// i18n: shared (non-screen) translations merged into each app's i18next instance
export { sharedTranslations } from './domain/i18n';
export type { SharedLocale } from './domain/i18n';

// Two-way ratings (passenger<->driver)
export {
  rateDriverAsPassenger,
  ratePassengerAsDriver,
} from './supabase/reviews';

// Promo code redemption at checkout
export {
  validatePromoCode,
  listActivePromotions,
} from './supabase/promotions';
