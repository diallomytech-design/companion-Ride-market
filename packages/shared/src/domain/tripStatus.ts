import { TripStatus, RideOfferStatus } from '../supabase/types';

export const TRIP_STATUS_LABELS: Record<TripStatus, string> = {
  pending: 'Awaiting Confirmation',
  confirmed: 'Confirmed',
  ongoing: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const OFFER_STATUS_LABELS: Record<RideOfferStatus, string> = {
  pending: 'Awaiting Response',
  accepted: 'Accepted',
  declined: 'Declined',
  expired: 'Expired',
  cancelled: 'Cancelled',
};

export const getTripStatusColor = (status: TripStatus): string => {
  switch (status) {
    case 'pending':
      return '#FFA500'; // orange
    case 'confirmed':
      return '#4285F4'; // blue
    case 'ongoing':
      return '#34A853'; // green
    case 'completed':
      return '#34A853'; // green
    case 'cancelled':
      return '#EA4335'; // red
    default:
      return '#999999'; // gray
  }
};

export const getOfferStatusColor = (status: RideOfferStatus): string => {
  switch (status) {
    case 'pending':
      return '#FFA500'; // orange
    case 'accepted':
      return '#34A853'; // green
    case 'declined':
      return '#EA4335'; // red
    case 'expired':
      return '#EA4335'; // red
    case 'cancelled':
      return '#EA4335'; // red
    default:
      return '#999999'; // gray
  }
};

export const isTripsEditable = (status: TripStatus): boolean => {
  return status === 'pending' || status === 'confirmed';
};

export const canTransitionTrip = (from: TripStatus, to: TripStatus): boolean => {
  const validTransitions: Record<TripStatus, TripStatus[]> = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['ongoing', 'cancelled'],
    ongoing: ['completed', 'cancelled'],
    completed: [],
    cancelled: [],
  };
  return validTransitions[from]?.includes(to) ?? false;
};

export const canOfferBeAccepted = (status: RideOfferStatus): boolean => {
  return status === 'pending';
};

export const canOfferBeDeclined = (status: RideOfferStatus): boolean => {
  return status === 'pending';
};
