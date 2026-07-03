// User
export interface User {
  id: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  rating: number;
  totalTrips: number;
  identityVerified: boolean;
  passengerVerified: boolean;
  memberSince: string; // ISO date
  bio?: string;
  reviews?: Review[];
}

// Ride (driver's posted ride)
export interface Ride {
  id: string;
  driverId: string;
  driverName: string;
  driverAvatar?: string;
  driverRating: number;
  driverTrips: number;
  driverVerified: boolean;
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: number;
  vehicleColor: string;
  vehicleType: string;
  fromCity: string;
  fromState: string;
  toCity: string;
  toState: string;
  departureTime: string; // ISO date
  arrivalTime: string; // ISO date
  price: number;
  totalSeats: number;
  availableSeats: number;
  amenities?: string[];
  note?: string;
  createdAt: string;
  updatedAt: string;
}

// Booking (passenger's reservation)
export interface Booking {
  id: string;
  userId: string;
  rideId: string;
  requestId?: string;
  status: 'active' | 'cancelled' | 'completed';
  driverName: string;
  driverAvatar?: string;
  driverRating: number;
  fromCity: string;
  toCity: string;
  departureTime: string; // ISO date
  arrivalTime: string; // ISO date
  pricePerSeat: number;
  seatsBooked: number;
  vehicleMake: string;
  vehicleModel: string;
  vehicleColor: string;
  bookedAt: string;
  cancelledAt?: string;
  otpCode?: string;
  otpExpiresAt?: string;
  otpVerified?: boolean;
}

// Chat
export interface Conversation {
  id: string;
  passengerUserId: string;
  driverId: string;
  driverName: string;
  driverAvatar?: string;
  passengerName: string;
  passengerAvatar?: string;
  rideId?: string;
  requestId?: string;
  lastMessage?: string;
  lastMessageTime?: string;
  passengerUnreadCount: number;
  driverUnreadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderRole: 'passenger' | 'driver';
  text: string;
  sentAt: string;
  readByPassenger: boolean;
  readByDriver: boolean;
  type: 'text' | 'locationOffer' | 'offerAccepted' | 'offerDeclined';
}

// Payments
export interface PaymentMethod {
  id: string;
  userId: string;
  stripePaymentMethodId: string;
  brand: string;
  last4: string;
  expiry: string; // MM/YY
  holder: string;
  isDefault: boolean;
}

export interface PaymentTransaction {
  id: string;
  userId: string;
  type: string;
  amount: number;
  description: string;
  route: string;
  date: string;
  cardLast4: string;
  status: string;
  stripePaymentIntentId?: string;
}

// Trips & History
export interface TripHistory {
  id: string;
  rideId: string;
  bookingId: string;
  status: string;
  driverName: string;
  driverAvatar?: string;
  fromCity: string;
  toCity: string;
  departureTime: string;
  arrivalTime: string;
  price: number;
  rating?: number;
}

// Reviews
export interface Review {
  id: string;
  rideId: string;
  bookingId: string;
  ratedByUserId: string;
  ratedUserId: string;
  rating: number; // 1-5
  comment?: string;
  isPassengerRating: boolean;
  createdAt: string;
  updatedAt: string;
}

// Notifications
export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  timeLabel: string;
  read: boolean;
  actionLabel?: string;
  actionRoute?: string;
  readAt?: string;
  createdAt: string;
}

// Tracking
export interface TrackingLocation {
  rideId: string;
  driverId: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
  speed?: number;
  timestamp: string;
}

// Emergency Contact
export interface EmergencyContact {
  id: string;
  userId: string;
  name: string;
  phone: string;
  relationship: string;
}
