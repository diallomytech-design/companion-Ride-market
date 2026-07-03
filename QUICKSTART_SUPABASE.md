# Supabase Quickstart for Passenger App

## 🚀 Setup (5 minutes)

### 1. Create Supabase Project
- Go to https://supabase.com and sign in
- Click "New Project"
- Name: `companion-ride-passenger` (or your choice)
- Region: closest to your users
- Save the database password

### 2. Get Your API Keys
- In Supabase dashboard, go to **Settings → API**
- Copy:
  - **SUPABASE_URL** (under "Project URL")
  - **SUPABASE_ANON_KEY** (under "anon public")

### 3. Configure Environment
Edit `.env` in project root:
```
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### 4. Create Database Schema
- In Supabase dashboard, go to **SQL Editor**
- Click **New Query**
- Copy entire contents from `supabase/migrations/20240703000001_initial_schema.sql`
- Paste and click **Run**
- Repeat with `supabase/migrations/20240703000002_offers_and_security.sql`
- Verify all tables created in **Database → Tables** tab

### 5. Enable Authentication
- Go to **Authentication → Providers**
- Enable **Email** provider
- Check "Confirm email"
- Toggle "Require email confirmation for signup"
- Go to **Authentication → URL Configuration**
- Set **Site URL**: `http://localhost:19006` (or your Expo dev server URL)

### 6. Start App
```bash
npm install
npm start
# Then press 'a' for Android or 'i' for iOS
```

### 7. Test
- Sign up with a test email
- Check Supabase **Authentication → Users** — should see your user
- Open app, sign in
- Should navigate to Main screen

---

## 🔑 Key Features Ready

### ✅ Authentication
- Supabase Auth (email + password)
- Secure session storage (expo-secure-store)
- Auto-session restore on app launch

### ✅ Ride Search & Booking
- `searchRides(from, to)` — live rides from DB
- `bookRide(rideId, seats)` — atomic booking via RPC (no overbooking possible)

### ✅ Two-Sided Marketplace (Offers)
- `createRideOffer(rideId, price, seats, message)` — passenger offers price
- `getDriverIncomingOffers(driverId)` — driver's pending offers (realtime)
- `acceptRideOffer(offerId)` — driver accepts (atomic, decrements seats)
- `declineRideOffer(offerId)` — driver declines
- `cancelRideOffer(offerId)` — passenger cancels own offer

### ✅ Driver Profiles
- `getDriverProfile(driverId)` — full driver + reviews
- Rating, verification badges, trip stats (read-only)

### ✅ Ride Preferences
- `getRidePreferences(userId)` — fetch saved prefs
- `updateRidePreferences(userId, prefs)` — save/update via upsert

### ✅ Trip History & Ratings
- `getUserTrips(userId)` — passenger's trips (realtime)
- `rateTrip(tripId, rating, review)` — passenger rates driver after trip

---

## 📡 Realtime Subscriptions (Optional)

The app is configured for real-time updates on:
- `rides` — new rides appear live
- `ride_offers` — offers & acceptances update live
- `trips` — trip status changes appear live

Example (ready to wire into screens):
```typescript
const channel = supabase
  .channel(`rides-${from}-${to}`)
  .on(
    'postgres_changes',
    { event: 'INSERT', table: 'rides', schema: 'public' },
    (payload) => {
      // New ride posted, update UI
    }
  )
  .subscribe();

return () => channel.unsubscribe();
```

---

## 🔐 Security Built-In

- **Row-Level Security** — users can only see their own trips
- **Atomic operations** — `book_ride_now` and `accept_ride_offer` prevent overbooking by construction
- **Column locks** — drivers can't self-set verification flags
- **Email confirmation** — unverified accounts can't book

---

## 🎯 Next Steps

1. **Wire UI to real data** (see `IMPLEMENTATION_COMPLETE_PASSENGER.md`):
   - `SearchResultsScreenEnhanced` → call `searchRides()`
   - `FareEstimationScreen` → add "Make an Offer" button
   - Create `MakeOfferScreen` and `OfferWaitingScreen`

2. **Build driver app** (when ready):
   - New folder: `apps/driver`
   - Shared types via `@companion/shared`
   - Driver screens: PostRide, IncomingOffers, etc.

3. **Optional features** (future):
   - Chat via Supabase Realtime or separate messaging table
   - Payments via Stripe integration
   - GPS tracking via custom location table
   - Admin dashboard for verification

---

## 🆘 Troubleshooting

### "Missing Supabase environment variables"
→ Check `.env` file exists and has both SUPABASE_URL and ANON_KEY

### "Tables not found"
→ Run both migration SQL files in Supabase SQL Editor; check **Database → Tables**

### "Authentication failed"
→ Verify email confirmation is enabled in **Authentication → Providers**

### "RLS policy violation"
→ Make sure you're signed in (check SecureStore tokens via `useSessionStore`)

### "Offer not found" when accepting
→ Ensure the offer `status` is still 'pending' (not already declined/expired)

---

## 📚 Resources

- **Supabase Docs:** https://supabase.com/docs
- **RLS Guide:** https://supabase.com/docs/guides/auth/row-level-security
- **Realtime:** https://supabase.com/docs/guides/realtime
- **JavaScript Client:** https://supabase.com/docs/reference/javascript/introduction

---

**Status: Ready to test! Just add your Supabase keys to `.env` and sign up.** 🎉
