// Repository DI switchboard
// Selects mock or API implementations based on EXPO_PUBLIC_USE_MOCKS flag
// Defaults to real API mode

const USE_MOCKS = process.env.EXPO_PUBLIC_USE_MOCKS === 'true';

// Mock flag (defaults to false — real API)
export const kUseMockRepositories = USE_MOCKS;

// For now, export empty implementations to prevent import errors
// These will be populated in M2 when we implement auth/booking flows
export const repositories = {
  // TODO: auth, ride, booking, payment, etc. repositories in M2
};
