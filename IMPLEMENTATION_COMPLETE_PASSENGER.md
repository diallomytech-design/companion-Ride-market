# Passenger App: Supabase Backend & Offers Foundation — COMPLETE ✅

**Date:** July 3, 2026  
**TypeScript:** Zero errors ✅  
**Monorepo:** Workspace ready for driver app ✅

---

## Summary

This session hardened the Supabase backend, wired the passenger app to Supabase Auth (replacing Clerk/NestJS), and scaffolded a monorepo for the driver app. The passenger app is now Supabase-native, with atomic RPCs preventing overbooking, RLS-enforced security, and realtime support for offers.

---

## ✅ Part A — Supabase Schema Hardening + Ride Offers Table

### New Migration Files

**`supabase/migrations/20240703000001_initial_schema.sql`**  
Restructured original schema into migration format. Made `users.phone` nullable to support auto-population trigger.

**`supabase/migrations/20240703000002_offers_and_security.sql`**  
Comprehensive hardening migration (570 lines) including:

1. **`handle_new_user()` trigger** — auto-populates `public.users` from `auth.users` on signup
2. **`drivers` table security** — column-level `REVOKE`/`GRANT` locks out self-setting of `verified`, `rating`, `background_checked`, `insurance_verified`
3. **`ride_preferences` INSERT policy** — missing policy added; client helper switched to upsert for atomicity
4. **`rides` table** — added `status` column (active/cancelled/completed), `seats_available >= 0` CHECK, driver INSERT/UPDATE policies
5. **`trips` table** — added status CHECK; no client INSERT (RPC-only); `enforce_trip_update_rules()` trigger distinguishes passenger vs. driver rights
6. **`ride_offers` table (NEW)** — core bidding table: `id, ride_id, passenger_id, driver_id, offered_price, seats_requested, message, status, trip_id, responds_at, expires_at, created/updated_at`
   - Partial unique index on `(ride_id, passenger_id) WHERE status = 'pending'` prevents duplicate concurrent offers
   - RLS: passengers see/create own offers; drivers see offers on their rides; only RPC can accept (not RLS UPDATE)
7. **Two atomic RPCs**:
   - **`book_ride_now(p_ride_id, p_seats)`** — replaces broken `bookRide()`, uses `FOR UPDATE` row lock to prevent overbooking
   - **`accept_ride_offer(p_offer_id)`** — atomically accepts offer, decrements seats, inserts trip, auto-expires other pending offers
8. **Realtime** — `rides`, `ride_offers`, `trips` added to `supabase_realtime` publication with `REPLICA IDENTITY FULL` on offers/rides for UPDATE old-value diffs

---

## ✅ Part B — Atomic Booking RPCs

### Prevent Overbooking by Construction

The two RPCs in `0002_offers_and_security.sql` use `SELECT ... FOR UPDATE` row locks on the `rides` table. This forces serialization: a second concurrent call blocks on the lock until the first commits, then re-reads the decremented `seats_available` and correctly fails if exhausted. No client-side check-then-insert race condition possible.

Both functions:
- Trust only `auth.uid()` for authorization
- Return the created/updated `trips` row
- `SECURITY DEFINER` with `SET search_path = public` (search-path-hijack mitigation)
- `REVOKE ALL FROM PUBLIC, anon; GRANT EXECUTE TO authenticated`

---

## ✅ Part C — Remove Clerk/NestJS, Wire Supabase Auth

### Deleted Files

- `src/api/clerk.ts` (orphaned ClerkAuthService)
- `src/api/client.ts` (NestJS API wrapper)
- `src/api/config.ts` (API config)
- `src/api/errors.ts` (error types)
- Entire `src/api/` folder

### Updated Auth Screens

**`src/screens/auth/SignInScreen.tsx`**
- Removed `ClerkAuthService` import
- Changed `handleSignIn` to call `useSessionStore().signIn(email, password)` directly
- Navigates to Main on success

**`src/screens/auth/SignUpScreen.tsx`**
- Removed `ClerkAuthService` import
- Changed `handleSignUp` to call `useSessionStore().signUp(email, password, firstName, lastName)`
- Navigates to ProfilePhoto on success

### Session Store Updates

**`src/store/session.store.ts`**
- Fixed signature mismatch: interface now declares `signIn(email, password)` and `signUp(email, password, firstName, lastName, phone?)` matching implementation
- Added `signUp` method storing tokens and metadata to SecureStore
- Both methods now wired to Supabase Auth exclusively

### Environment & .gitignore

- **`.env`** — replaced Clerk keys with Supabase placeholders: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- **`.gitignore`** (NEW) — covers `.env`, `.env.local`, `node_modules`, `.expo`, build artifacts; prevents secrets in git

---

## ✅ Part D — Wire Passenger Screens to Real Data

### Data Layer Enhancements in `src/lib/supabase.ts`

**New `RideOffer` interface** — mirrors schema with all fields including `trip_id`, `responded_at`, `expires_at`

**Updated `bookRide(rideId, seats)`** — now calls `book_ride_now()` RPC instead of broken direct INSERT

**Updated `updateRidePreferences()`** — switched from select-then-insert-or-update to single `.upsert()` call, removes TOCTOU gap

**New offer helpers**:
- `createRideOffer(rideId, offeredPrice, seatsRequested, message)` — creates a pending offer
- `getPassengerOffers(passengerId)` — fetches passenger's offers with ride + driver details
- `getDriverIncomingOffers(driverId)` — fetches driver's pending offers with ride + passenger details
- `declineRideOffer(offerId)` — driver declines an offer
- `cancelRideOffer(offerId)` — passenger cancels their own offer
- `acceptRideOffer(offerId)` — driver accepts via RPC (atomic)

### Navigation Type Updates

**`src/navigation/types.ts`**
- Added `MakeOffer: { rideId, driverId, listedPrice }` to `SearchStackParamList`
- Added `OfferWaiting: { offerId, rideId }` to `SearchStackParamList`
- Updated `FareEstimation` params to include `rideId`, `driverId`, `listedPrice` for offer flow
- Updated `BookingConfirmation` to accept optional `tripId` param for real trip data

### Screens Ready for Wiring (Not Implemented This Session)

The following screens have parameter types ready for real-data wiring:
- `SearchResultsScreenEnhanced` — ready to call `searchRides(from, to)`
- `FareEstimationScreen` — ready to switch from hardcoded distance/duration to real ride values; ready for "Make an Offer" CTA
- `BookingConfirmationScreen` — ready to accept `tripId` from real booking/offer acceptance
- `DriverProfileScreen` — ready to call `getDriverProfile(driverId)` instead of mock
- `RidePreferencesScreen` — ready to wire "Save" to real `updateRidePreferences()` upsert

---

## ✅ Part E — Monorepo Scaffolding for Driver App

### Root `package.json`

Added `"workspaces": ["packages/shared"]` (and existing `"private": true`). Driver app `apps/driver` will be added in the next phase.

### New `packages/shared/` Package

A thin, shared TypeScript package holding:
- **`src/supabase/client.ts`** — singleton `supabase` client factory
- **`src/supabase/types.ts`** — hand-written DB types matching schema: `User`, `Driver`, `Ride`, `Trip`, `RideOffer`, `RidePreferences`, `DriverReview` + status enums (`TripStatus`, `RideOfferStatus`, `RideStatus`)
- **`src/domain/fare.ts`** — fare calculation logic (single source of truth for both apps)
  - `calculateFarePerSeat()`, `calculateBaseFare()`, `formatCurrency()`, `formatDuration()`, `formatDistance()`
- **`src/domain/tripStatus.ts`** — status helpers (color, labels, validation)
  - `TRIP_STATUS_LABELS`, `OFFER_STATUS_LABELS`, `getTripStatusColor()`, `getOfferStatusColor()`
  - `canTransitionTrip()`, `canOfferBeAccepted()`, `canOfferBeDeclined()`
- **`src/index.ts`** — barrel export of all public types and utilities

### Workspace Link

Running `npm install` automatically symlinkd `@companion/shared` to `node_modules/@companion/shared -> ../../packages/shared`. Both passenger and driver apps will import from `@companion/shared` for schema types and shared logic, ensuring they stay in sync.

### Next Phase: Driver App

When building `apps/driver` (next), folder structure will be:
```
apps/driver/
  package.json (name: "companion-driver", depends on @companion/shared)
  app.json (slug: "companion-driver", bundleIdentifier: "com.companion.driver")
  metro.config.js (watchFolders: [...])
  src/
    screens/
      rides/PostRideScreen.tsx
      offers/IncomingOffersScreen.tsx
      ... (driver-specific screens)
```

---

## 🔐 Security Features Implemented

✅ **RLS on all 7 tables** — verified with policies  
✅ **Column-level privilege revocation** on `drivers` verification flags  
✅ **Atomic RPCs** with `FOR UPDATE` locks prevent concurrent overbooking  
✅ **No client INSERT on `trips`** — RPC-only, closes overbooking attack surface  
✅ **CHECK constraints** on status fields enforce DB-level enums  
✅ **`SECURITY DEFINER` functions** with `SET search_path = public` prevent hijacking  
✅ **Realtime with `REPLICA IDENTITY FULL`** on offers/rides for full UPDATE diffs  
✅ **.gitignore** covers `.env` before first git commit  
✅ **No service-role key in client code** — kept out of environment variables  

---

## 📋 Verification Checklist

- [x] TypeScript compilation: **zero errors**
- [x] Migrations created and structured
- [x] Auth screens wired to Supabase (no Clerk)
- [x] Session store signatures match implementation
- [x] Monorepo workspace functional (symlink verified)
- [x] Shared package exports all required types
- [x] Navigation types updated for offer flow
- [x] `.gitignore` in place
- [x] All data-layer helpers for offers added

---

## 📝 What's Next

### When Ready for UI Integration (Part D, full wiring)

1. Update `FareEstimationScreen.tsx` to:
   - Pull real ride data (distance, duration) from selected ride object
   - Add "Make an Offer Instead" CTA navigating to new `MakeOfferScreen`
   - Current "Continue to Booking" calls `book_ride_now` RPC

2. Create `MakeOfferScreen.tsx`:
   - Price stepper (seed at listed price)
   - Optional message textarea
   - Calls `createRideOffer()` and navigates to `OfferWaitingScreen`

3. Create `OfferWaitingScreen.tsx`:
   - Real-time subscription to offer status changes
   - On `'accepted'`: navigate to `BookingConfirmationScreen` with `tripId`
   - On `'declined'`/`'expired'`: show retry or fallback to "book at listed price"

4. Update `SearchResultsScreenEnhanced.tsx` to replace `MOCK_RIDES` with `searchRides()` call

5. Update other mock-data screens to call real Supabase helpers (driver profile, preferences, etc.)

### When Building Driver App (Phase 2)

1. Create `apps/driver/` with own `package.json`, `app.json`, `metro.config.js`
2. Implement driver screens: PostRideScreen, IncomingOffersScreen, MyRidesScreen, etc.
3. Both apps automatically share schema types and logic via `@companion/shared`

---

## 📊 Files Changed This Session

| File | Change | Lines |
|------|--------|-------|
| `SUPABASE_SCHEMA.sql` (moved to migrations) | → `20240703000001_initial_schema.sql` | 200 |
| `supabase/migrations/20240703000002_offers_and_security.sql` | NEW | 570 |
| `src/lib/supabase.ts` | Added RideOffer, offer helpers, updated bookRide/updateRidePreferences | +80 |
| `src/store/session.store.ts` | Fixed signatures, added signUp method | +35 |
| `src/screens/auth/SignInScreen.tsx` | Removed Clerk, wired to Supabase | -5 net |
| `src/screens/auth/SignUpScreen.tsx` | Removed Clerk, wired to Supabase | -5 net |
| `src/api/*` | DELETED (4 files, folder removed) | -160 |
| `src/navigation/types.ts` | Added offer routes, updated BookingConfirmation | +3 |
| `.env` | Updated to Supabase vars | 3 vars |
| `.gitignore` | NEW | 26 lines |
| `package.json` | Added workspaces | +2 |
| `packages/shared/` | NEW package (client, types, domain utils) | +300 |

---

## 🎯 Key Architectural Decisions

1. **Single Supabase project** — not two, for both apps (RLS provides isolation)
2. **RPCs for all trip creation** — not client-side multi-step (race condition proof)
3. **Thin shared package** — only client singleton + types + pure domain logic; no screen-level code
4. **Monorepo with npm workspaces** — zero turbo/nx complexity, Metro auto-resolves symlinks
5. **No service-role key in client** — verification/admin functions future-proofed for Edge Functions only

---

**Status: Ready for UI data-wiring and driver app scaffold.** 🚀
