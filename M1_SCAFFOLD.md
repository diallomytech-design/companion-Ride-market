# Milestone 1: Scaffold & Shell — Complete ✅

## What's been built

### Core Infrastructure
- **Theme system** (`src/theme/tokens.ts`, `ThemeProvider.tsx`) — Lime/Charcoal color scheme, spacing scale (8dp), radius scale, typography (Poppins), animation durations (150/300/500/800ms)
- **Session store** (`src/store/session.store.ts`) — Zustand-based auth state, secure token storage via expo-secure-store
- **API client** (`src/api/client.ts`, `config.ts`, `errors.ts`) — HTTP wrapper with 401 → refresh-retry-once → sign-out pattern
- **Domain types** (`src/types/index.ts`) — User, Ride, Booking, Conversation/Message, Payment, Review, Notification, etc. (no codegen, flat hand-written TS)

### Navigation Structure
- **Root navigator** — conditionally renders AuthStack (unauthenticated) or MainStack (authenticated)
- **Auth stack** — Welcome, PhoneEntry, OtpVerify, SignIn, SignUp, ProfileSetup (all placeholders)
- **Main tabs** — 5-tab bottom-tab navigator: Home, Search, Trips, Messages, Profile (each with nested stack for detail screens)
- **Modal stacks** — RideDetail, BookingFlow, Tracking, Chat, Notifications (presented over tabs)

### Placeholder Screens
- All screens render as simple text placeholders with proper theme colors applied
- Navigation is fully wired — you can tap between all tabs and open/close modals

### Dependencies Installed
- React Navigation (`@react-navigation/native`, `@react-navigation/bottom-tabs`, `@react-navigation/native-stack`)
- Zustand (session state)
- TanStack Query (server state, not yet used)
- Expo ecosystem (secure-store, image, font, splash-screen, dev-client setup)
- Socket.io-client (placeholder, wired in M4)
- react-native-maps (placeholder, wired in M4)

## Running M1

```bash
# Install deps (already done)
npm install

# Run on iOS simulator
npm run ios

# Or run dev server
npx expo start
```

The app will:
1. Show a splash screen
2. Restore session from secure storage (will be empty initially)
3. Route to AuthStack
4. Display the Welcome screen (placeholder)
5. Allow navigation between all auth and main screens via bottom tabs

## What's NOT in M1

- Real authentication logic (OTP sending/verifying)
- API calls to backend
- Live map, tracking, chat, payments
- Mock repositories (will add in M2)
- Forms or functional UI components

## Next: M2

M2 will add:
- Auth screens with real OTP flow (mock-backed)
- Home screen with featured rides
- Search form + results
- RideDetail screen
- Full BookingFlow (pickup location, guests, confirmation, payment)
- All against mock repositories before real API integration in M3
