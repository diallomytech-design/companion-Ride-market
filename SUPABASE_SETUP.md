# Supabase Setup Guide - Companion Ride App

## 📋 Prerequisites

- Supabase account (free at https://supabase.com)
- Node.js and npm installed

---

## 🚀 Step 1: Create Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Sign in or create an account
3. Click "New Project"
4. Enter project details:
   - **Name:** `companion-ride`
   - **Database Password:** Create a strong password (save it!)
   - **Region:** Choose closest to your users
5. Click "Create New Project" and wait for it to initialize (2-3 minutes)

---

## 🔑 Step 2: Get API Keys

1. In Supabase dashboard, go to **Settings → API**
2. Under "Project API Keys", copy:
   - **`SUPABASE_URL`** (labeled as "URL")
   - **`SUPABASE_ANON_KEY`** (labeled as "anon public")

---

## 📝 Step 3: Configure Environment Variables

1. In your project root, create `.env` file:

```bash
cp .env.example .env
```

2. Edit `.env` and add your keys:

```
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anonymous-key-here
```

**⚠️ IMPORTANT:** Never commit `.env` to git. Add to `.gitignore`:

```
.env
.env.local
```

---

## 🗄️ Step 4: Create Database Schema

### Option A: Using Supabase SQL Editor (Recommended)

1. In Supabase dashboard, go to **SQL Editor**
2. Click **"New Query"**
3. Copy the entire contents of `SUPABASE_SCHEMA.sql`
4. Paste into the SQL editor
5. Click **"Run"** button
6. Wait for confirmation ✅

### Option B: Using psql

```bash
# Get connection string from Settings → Database
psql "your-connection-string" -f SUPABASE_SCHEMA.sql
```

---

## ✅ Step 5: Verify Tables Created

1. Go to **Supabase Dashboard → Database → Tables**
2. Verify you see these tables:
   - ✅ `users`
   - ✅ `drivers`
   - ✅ `rides`
   - ✅ `trips`
   - ✅ `ride_preferences`
   - ✅ `driver_reviews`

---

## 🔐 Step 6: Enable Authentication

1. Go to **Authentication → Providers**
2. Enable **Email** provider:
   - Enable "Confirm email"
   - Set email confirmation to "Required for signup"
3. Save changes

---

## 🛡️ Step 7: Configure Auth Settings

1. Go to **Authentication → URL Configuration**
2. Set:
   - **Site URL:** `http://localhost:19006` (for development)
   - **Redirect URLs:** `exp://localhost:19006`

3. Go to **Authentication → Policies**
4. Verify policies are enabled (they should be by default)

---

## 💻 Step 8: Update App Code

### Already Updated ✅

The following files are already configured to use Supabase:

- `src/lib/supabase.ts` - Supabase client & helpers
- `src/store/session.store.ts` - Zustand store with Supabase auth

### Environment Loading

The app automatically loads `.env` variables in:
- iOS/Android: Handled by Expo
- Simulator: Read from `.env` file

---

## 🧪 Step 9: Test Integration

### Test Authentication

```bash
npm start
```

Then in the app:
1. Go to Sign Up
2. Enter email and password
3. Confirm you receive confirmation email
4. Complete sign-up
5. Go to Supabase Dashboard → Authentication → Users
6. Verify your user appears there ✅

### Test Database

1. Create a trip in the app
2. Go to Supabase Dashboard → SQL Editor
3. Run: `SELECT * FROM trips;`
4. Verify your trip appears ✅

---

## 📊 Database Structure

### Users Table
```
id (UUID) - Primary Key, linked to auth.users
email (TEXT) - User email
phone (TEXT) - User phone
first_name (TEXT) - First name
last_name (TEXT) - Last name
avatar_url (TEXT) - Profile photo URL
```

### Drivers Table
```
id (UUID) - Primary Key
user_id (UUID) - Foreign Key to users
vehicle_type (TEXT) - Car model
license_plate (TEXT) - License plate
rating (DECIMAL) - Average rating
total_trips (INTEGER) - Number of completed trips
verified (BOOLEAN) - ID verification status
background_checked (BOOLEAN) - Background check status
```

### Rides Table
```
id (UUID) - Primary Key
driver_id (UUID) - Foreign Key to drivers
from_location (TEXT) - Pickup location
to_location (TEXT) - Dropoff location
departure_time (TIMESTAMP) - Trip departure
price_per_seat (DECIMAL) - Price per seat
seats_available (INTEGER) - Available seats
comfort_level (TEXT) - economy/comfort/premium
amenities (TEXT[]) - Array of amenities
```

### Trips Table
```
id (UUID) - Primary Key
passenger_id (UUID) - Foreign Key to users
driver_id (UUID) - Foreign Key to drivers
ride_id (UUID) - Foreign Key to rides
final_price (DECIMAL) - Amount paid
status (TEXT) - pending/confirmed/completed/cancelled
rating (INTEGER) - Passenger rating (1-5)
review (TEXT) - Passenger review text
expense_category (TEXT) - personal/business/other
```

### Ride Preferences Table
```
id (UUID) - Primary Key
user_id (UUID) - Foreign Key to users
music_preference (TEXT) - off/soft/normal/loud
temperature_preference (TEXT) - cold/normal/warm
conversation_level (TEXT) - quiet/normal/chatty
pet_friendly (BOOLEAN) - Comfortable with pets
food_and_drinks (BOOLEAN) - Accept drinks/snacks
```

---

## 🔄 Real-Time Updates (Optional)

Supabase supports real-time subscriptions. To enable:

```typescript
import { supabase } from '@/lib/supabase';

// Subscribe to trips
const subscription = supabase
  .from('trips')
  .on('*', (payload) => {
    console.log('Trip updated:', payload);
  })
  .subscribe();

// Cleanup
subscription.unsubscribe();
```

---

## 🆘 Troubleshooting

### Issue: "Missing Supabase environment variables"

**Solution:**
1. Verify `.env` file exists in project root
2. Check variables match exactly:
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
3. Restart Metro: `npm start -- --reset-cache`

### Issue: "Tables not found" error

**Solution:**
1. Go to Supabase Dashboard → Database → Tables
2. Verify all tables are created
3. Re-run `SUPABASE_SCHEMA.sql` if missing

### Issue: "Authentication failed"

**Solution:**
1. Check email confirmation is enabled
2. Verify user exists in Supabase Dashboard
3. Check Auth policies are enabled

### Issue: "RLS policy violation"

**Solution:**
1. Go to Supabase Dashboard → Database → Policies
2. Verify policies match `SUPABASE_SCHEMA.sql`
3. Re-run schema setup if needed

---

## 📚 Useful Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Supabase Auth Guide](https://supabase.com/docs/guides/auth)
- [Supabase RLS Policies](https://supabase.com/docs/guides/auth/row-level-security)
- [JavaScript Client Library](https://supabase.com/docs/reference/javascript/introduction)

---

## 🎯 Next Steps

After setup:

1. ✅ Test authentication flow
2. ✅ Verify database operations
3. ✅ Check real-time updates
4. ✅ Test in simulator
5. ✅ Deploy to production

---

## 🚀 Production Checklist

- [ ] `.env` NOT committed to git
- [ ] `.env.example` has dummy values
- [ ] RLS policies enabled on all tables
- [ ] Auth email confirmation enabled
- [ ] Database backups enabled
- [ ] SSL enforced
- [ ] Rate limiting configured
- [ ] Monitoring enabled

---

## 💡 Tips

- Use Supabase Studio for quick database exploration
- Enable "Verbose Errors" during development (Settings → General)
- Test with sample data before production
- Monitor logs in Supabase Dashboard
- Use Supabase CLI for local development

---

Questions? Check Supabase docs or GitHub issues! 🎉
