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
  PaymentConfirmation: { ride: any; seats?: number };
  RequestRide: { from?: string; to?: string; date?: string };
};

export type TripsStackParamList = {
  Trips: undefined;
  TripDetail: { bookingId: string };
  TripDetailPassenger: { trip?: any };
  RideReceipt: { tripId?: string };
  RatingScreen: { tripId: string; participantName: string; role: 'driver' | 'passenger' };
};

export type MessagesStackParamList = {
  Messages: undefined;
  Conversation: { tripId: string; participantName: string; participantAvatar: string | null };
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
  AudioRecordingInfo: undefined;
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
  LiveTracking: { bookingId?: string };
  DriverProfile: { driverId?: string };
};
