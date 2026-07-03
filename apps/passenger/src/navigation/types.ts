export type RootStackParamList = {
  Splash: undefined;
  Auth: undefined;
  Onboarding: undefined;
  Main: undefined;
  NotFound: undefined;
};

export type AuthStackParamList = {
  Welcome: undefined;
  PhoneEntry: undefined;
  OtpVerify: { phone: string };
  SignIn: undefined;
  SignUp: undefined;
  ProfilePhoto: undefined;
};

export type MainTabParamList = {
  HomeTab: undefined;
  SearchTab: undefined;
  TripsTab: undefined;
  MessagesTab: undefined;
  ProfileTab: undefined;
};

export type HomeStackParamList = {
  Home: undefined;
};

export type SearchStackParamList = {
  Search: undefined;
  SearchResults: { from?: string; to?: string; date?: string };
  TripDetails: { rideId?: string; driverName?: string; from?: string; to?: string; date?: string; departureTime?: string };
  FareEstimation: { from?: string; to?: string; distance?: number; duration?: number; selectedRideType?: string; rideId?: string; driverId?: string; listedPrice?: number };
  MakeOffer: { rideId: string; driverId: string; listedPrice: number };
  OfferWaiting: { offerId: string; rideId: string };
};

export type TripsStackParamList = {
  Trips: undefined;
  TripDetail: { bookingId: string };
  TripDetailPassenger: { trip?: any };
  RideReceipt: { tripId?: string };
};

export type MessagesStackParamList = {
  Messages: undefined;
  Conversation: { conversation: any };
};

export type ProfileStackParamList = {
  Profile: undefined;
  ProfileEdit: undefined;
  Settings: undefined;
  PaymentMethods: undefined;
  PaymentHistory: undefined;
  EmergencyContacts: undefined;
  Wallet: undefined;
  SavedPlaces: undefined;
  PromoCodes: undefined;
  Safety: undefined;
  Referral: undefined;
  TripAnalytics: undefined;
  RidePreferences: { preferences?: any };
};

export type MainStackParamList = {
  MainTabs: undefined;
  RideDetail: { rideId: string };
  BookingFlow: undefined;
  Tracking: { bookingId?: string };
  Chat: { conversationId: string };
  Notifications: undefined;
  DocumentUpload: { rideId?: string; driverName?: string; from?: string; to?: string };
  DocumentVerification: { rideId?: string; driverName?: string; from?: string; to?: string };
  Payment: { rideId?: string; driverName?: string; from?: string; to?: string };
  BookingConfirmation: { rideId?: string; driverName?: string; from?: string; to?: string; price?: number; cardLastFour?: string; tripId?: string };
  LiveTracking: { bookingId?: string };
  RideScheduling: undefined;
  DriverProfile: { driverId?: string };
};
