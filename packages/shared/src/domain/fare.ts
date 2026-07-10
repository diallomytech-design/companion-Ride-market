// Fare calculation utilities — single source of truth across both apps
// Prevents calculation divergence between passenger and driver UIs

export const calculateFarePerSeat = (
  pricePerSeat: number,
  seats: number = 1
): number => {
  return pricePerSeat * seats;
};

export const calculateBaseFare = (
  basePrice: number,
  distance: number = 0,
  duration: number = 0
): number => {
  return basePrice + (distance * 0.5) + (duration * 0.1);
};

export const formatCurrency = (amount: number, currency = 'USD', locale = 'en-US'): string => {
  const formatter = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return formatter.format(amount);
};

export const formatDuration = (minutes: number): string => {
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
};

export const formatDistance = (km: number): string => {
  return `${km.toFixed(1)} km`;
};
