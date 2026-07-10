import type { OfferCardData } from '../components/offers/OfferCard';

// Raw shape returned by getDriverIncomingOffers: RideOffer rows joined with
// their parent `ride` and requesting `passenger`. Field names below match the
// actual Postgres schema (see supabase/migrations/20240703000001_initial_schema.sql
// and 20240703000002_offers_and_security.sql) — NOT the display-friendly names
// used in OfferCardData, which callers map into.
export interface RawOffer {
  id: string;
  seats_requested: number;
  offered_price: number;
  message: string | null;
  expires_at: string | null;
  ride: {
    from_location: string;
    to_location: string;
    departure_time: string;
    price_per_seat: number | null;
  } | null;
  passenger: {
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
  } | null;
}

export function toCardData(raw: RawOffer): OfferCardData {
  const passengerName =
    [raw.passenger?.first_name, raw.passenger?.last_name].filter(Boolean).join(' ') ||
    'Passenger';

  return {
    id: raw.id,
    seatsRequested: raw.seats_requested,
    offeredPrice: raw.offered_price,
    message: raw.message,
    expiresAt: raw.expires_at,
    pricePerSeat: raw.ride?.price_per_seat ?? null,
    fromLocation: raw.ride?.from_location || 'Unknown origin',
    toLocation: raw.ride?.to_location || 'Unknown destination',
    departureTime: raw.ride?.departure_time || raw.id,
    passengerName,
    passengerAvatarUrl: raw.passenger?.avatar_url || null,
  };
}
