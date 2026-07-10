// Shared Supabase database types across passenger and driver apps
// Single source of truth for schema shape

// Trip and Offer status types with CHECK constraint enforcement at DB level
export type TripStatus = 'pending' | 'confirmed' | 'ongoing' | 'completed' | 'cancelled';
export type RideOfferStatus = 'pending' | 'accepted' | 'declined' | 'expired' | 'cancelled' | 'payment_failed';
export type PaymentStatus = 'requires_capture' | 'captured' | 'canceled' | 'failed';
export type RideStatus = 'active' | 'cancelled' | 'completed';

// Database row types matching schema
export interface User {
  id: string;
  email: string;
  phone: string | null;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  stripe_customer_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Driver {
  id: string;
  user_id: string;
  vehicle_type: string;
  license_plate: string;
  car_image_url: string | null;
  rating: number;
  total_trips: number;
  years_active: number;
  acceptance_rate: number;
  cancellation_rate: number;
  completion_rate: number;
  verified: boolean;
  background_checked: boolean;
  insurance_verified: boolean;
  stripe_account_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Ride {
  id: string;
  driver_id: string;
  from_location: string;
  to_location: string;
  departure_time: string;
  arrival_time: string;
  distance: number | null;
  duration: number | null;
  base_price: number;
  price_per_seat: number;
  seats_available: number;
  comfort_level: string;
  amenities: string[];
  stops: number;
  status: RideStatus;
  created_at: string;
  updated_at: string;
}

export interface Trip {
  id: string;
  passenger_id: string;
  driver_id: string;
  ride_id: string;
  from_location: string;
  to_location: string;
  departure_time: string | null;
  arrival_time: string | null;
  final_price: number;
  status: TripStatus;
  rating: number | null;
  review: string | null;
  passenger_rating: number | null;
  passenger_review: string | null;
  expense_category: string;
  created_at: string;
  updated_at: string;
}

export interface RideOffer {
  id: string;
  ride_id: string;
  passenger_id: string;
  driver_id: string;
  offered_price: number;
  seats_requested: number;
  message: string | null;
  status: RideOfferStatus;
  trip_id: string | null;
  responded_at: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface RidePreferences {
  id: string;
  user_id: string;
  music_preference: string;
  temperature_preference: string;
  conversation_level: string;
  window_preference: string;
  route_preference: string;
  smoking_policy: string;
  pet_friendly: boolean;
  food_and_drinks: boolean;
  alongside_other_passengers: boolean;
  created_at: string;
  updated_at: string;
}

export interface DriverReview {
  id: string;
  driver_id: string;
  passenger_id: string;
  trip_id: string;
  rating: number;
  text: string | null;
  created_at: string;
}

export type DocumentType = 'license' | 'insurance' | 'vehicle_registration' | 'selfie';
export type DocumentStatus = 'pending' | 'approved' | 'rejected';

export interface DriverDocument {
  id: string;
  driver_id: string;
  doc_type: DocumentType;
  storage_path: string;
  status: DocumentStatus;
  rejection_reason: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Admin {
  user_id: string;
  role: 'reviewer' | 'superadmin';
  created_at: string;
}

export interface Message {
  id: string;
  trip_id: string;
  sender_id: string;
  passenger_id: string;
  driver_user_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
  deleted_at: string | null;
}

export interface Payment {
  id: string;
  ride_offer_id: string;
  passenger_id: string;
  stripe_payment_intent_id: string;
  amount: number;
  status: PaymentStatus;
  created_at: string;
  updated_at: string;
}

export type PayoutStatus = 'pending' | 'paid' | 'failed';

export interface Payout {
  id: string;
  driver_id: string;
  stripe_transfer_id: string | null;
  amount: number;
  status: PayoutStatus;
  created_at: string;
  updated_at: string;
}

export interface PayoutStatusResponse {
  hasAccount: boolean;
  payoutsEnabled: boolean;
  availableBalance: number;
}

export type PromotionType = 'coupon' | 'passenger_discount' | 'driver_bonus' | 'referral';
export type PromotionDiscountKind = 'percent' | 'fixed';
export type PromotionAudience = 'all' | 'new_users' | 'drivers' | 'passengers';
export type PromotionStatus = 'active' | 'paused' | 'expired';

export interface Promotion {
  id: string;
  code: string;
  title: string;
  type: PromotionType;
  discount_kind: PromotionDiscountKind;
  discount_value: number;
  usage_count: number;
  usage_limit: number | null;
  audience: PromotionAudience;
  status: PromotionStatus;
  expires_at: string | null;
  min_ride_price: number | null;
  created_at: string;
}

export interface PromoValidationResult {
  valid: boolean;
  reason: string | null;
  promotion_id: string | null;
  discount_kind: PromotionDiscountKind | null;
  discount_value: number | null;
  discounted_price: number | null;
}
