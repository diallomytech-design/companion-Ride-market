-- Companion Ride App - Offers & Security Hardening Migration
-- Implements: auto-user creation, driver INSERT/UPDATE policies, ride_offers table, atomic RPCs, realtime

-- ============================================================================
-- PART 1: Fix users table for auto-population via trigger
-- ============================================================================

-- Make phone nullable so signup can't fail if phone is missing
ALTER TABLE users ALTER COLUMN phone DROP NOT NULL;

-- Create trigger to auto-populate public.users from auth.users on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, phone, first_name, last_name)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'phone',
    NEW.raw_user_meta_data->>'first_name',
    NEW.raw_user_meta_data->>'last_name'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- PART 2: Drivers table — add RLS policies + column-level security
-- ============================================================================

-- Add INSERT/UPDATE RLS policies for drivers
CREATE POLICY "Drivers can insert their own driver profile" ON drivers
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Drivers can update their own driver profile" ON drivers
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Column-level privileges: restrict what fields drivers can write
-- First, revoke all write access, then grant back only safe columns
REVOKE INSERT, UPDATE ON drivers FROM authenticated;

-- Only these columns are driver-writable: vehicle type, license plate, car image, years active, user_id (for insert)
GRANT INSERT (user_id, vehicle_type, license_plate, car_image_url, years_active) ON drivers TO authenticated;
GRANT UPDATE (vehicle_type, license_plate, car_image_url, years_active) ON drivers TO authenticated;

-- Verification flags and reputation stats intentionally excluded: verified, background_checked,
-- insurance_verified, rating, total_trips, acceptance_rate, cancellation_rate, completion_rate,
-- created_at, updated_at are never directly writable by drivers.

-- RPC for admin verification (service_role only, used by backend/Edge Functions)
CREATE OR REPLACE FUNCTION public.admin_set_driver_verification(
  p_driver_id UUID,
  p_verified BOOLEAN DEFAULT NULL,
  p_background_checked BOOLEAN DEFAULT NULL,
  p_insurance_verified BOOLEAN DEFAULT NULL
) RETURNS drivers
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_driver drivers%ROWTYPE;
BEGIN
  UPDATE drivers SET
    verified = COALESCE(p_verified, verified),
    background_checked = COALESCE(p_background_checked, background_checked),
    insurance_verified = COALESCE(p_insurance_verified, insurance_verified),
    updated_at = CURRENT_TIMESTAMP
  WHERE id = p_driver_id
  RETURNING * INTO v_driver;
  RETURN v_driver;
END;
$$;

-- Only service_role can call this function
REVOKE ALL ON FUNCTION public.admin_set_driver_verification(UUID, BOOLEAN, BOOLEAN, BOOLEAN) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_driver_verification(UUID, BOOLEAN, BOOLEAN, BOOLEAN) TO service_role;

-- ============================================================================
-- PART 3: Ride Preferences table — add missing INSERT policy
-- ============================================================================

CREATE POLICY "Users can insert their own preferences" ON ride_preferences
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- PART 4: Rides table — add status column, CHECK constraints, RLS policies
-- ============================================================================

-- Add status column to allow drivers to retract/cancel rides, keeps stale rides out of search
ALTER TABLE rides ADD COLUMN status TEXT NOT NULL DEFAULT 'active'
  CHECK (status IN ('active', 'cancelled', 'completed'));

-- Add constraint: seats_available can't go negative
ALTER TABLE rides ADD CONSTRAINT rides_seats_available_nonneg CHECK (seats_available >= 0);

-- Replace the public SELECT policy to exclude inactive rides
DROP POLICY "Anyone can view available rides" ON rides;

CREATE POLICY "Anyone can view available active rides" ON rides
  FOR SELECT USING (status = 'active' AND seats_available > 0);

-- Add INSERT policy: only drivers can post rides
CREATE POLICY "Drivers can insert their own rides" ON rides
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM drivers d WHERE d.id = rides.driver_id AND d.user_id = auth.uid())
  );

-- Add UPDATE policy: only the owning driver can update their rides
CREATE POLICY "Drivers can update their own rides" ON rides
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM drivers d WHERE d.id = rides.driver_id AND d.user_id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM drivers d WHERE d.id = rides.driver_id AND d.user_id = auth.uid())
  );

-- ============================================================================
-- PART 5: Trips table — add CHECK constraint, driver UPDATE policy, no INSERT policy
-- ============================================================================

-- Add CHECK constraint for status enum
ALTER TABLE trips ADD CONSTRAINT trips_status_check
  CHECK (status IN ('pending', 'confirmed', 'ongoing', 'completed', 'cancelled'));

-- Add UPDATE policy for drivers (can update status and trip metadata)
CREATE POLICY "Drivers can update trips they are driving" ON trips
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM drivers d WHERE d.id = trips.driver_id AND d.user_id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM drivers d WHERE d.id = trips.driver_id AND d.user_id = auth.uid())
  );

-- Column-level security: restrict what authenticated users can write
REVOKE UPDATE ON trips FROM authenticated;
GRANT UPDATE (status, rating, review, expense_category) ON trips TO authenticated;

-- Trigger to enforce role-based update rules (passenger vs driver)
-- Prevents drivers from setting ratings, prevents passengers from driving status forward, etc.
CREATE OR REPLACE FUNCTION public.enforce_trip_update_rules()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_caller UUID := auth.uid();
  v_is_passenger BOOLEAN := v_caller = OLD.passenger_id;
  v_is_driver BOOLEAN := EXISTS (SELECT 1 FROM drivers d WHERE d.id = OLD.driver_id AND d.user_id = v_caller);
BEGIN
  -- Core fields are immutable
  IF NEW.passenger_id <> OLD.passenger_id OR NEW.driver_id <> OLD.driver_id
     OR NEW.ride_id <> OLD.ride_id OR NEW.final_price <> OLD.final_price THEN
    RAISE EXCEPTION 'Cannot modify core trip fields' USING ERRCODE = '42501';
  END IF;

  -- Passenger-only: can only cancel
  IF v_is_passenger AND NOT v_is_driver THEN
    IF NEW.status <> OLD.status AND NEW.status <> 'cancelled' THEN
      RAISE EXCEPTION 'Passengers may only cancel trips' USING ERRCODE = '42501';
    END IF;
  END IF;

  -- Driver-only: can't set passenger rating/review, can only drive status forward
  IF v_is_driver AND NOT v_is_passenger THEN
    IF NEW.rating IS DISTINCT FROM OLD.rating OR NEW.review IS DISTINCT FROM OLD.review THEN
      RAISE EXCEPTION 'Drivers cannot set passenger rating/review' USING ERRCODE = '42501';
    END IF;
    IF NOT (
      (OLD.status = 'confirmed' AND NEW.status IN ('ongoing', 'cancelled')) OR
      (OLD.status = 'ongoing' AND NEW.status IN ('completed', 'cancelled')) OR
      (NEW.status = OLD.status)
    ) THEN
      RAISE EXCEPTION 'Invalid trip status transition' USING ERRCODE = '22023';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trips_enforce_update_rules
  BEFORE UPDATE ON trips FOR EACH ROW EXECUTE FUNCTION public.enforce_trip_update_rules();

-- Deliberately NO INSERT policy on trips — all trip creation goes through RPCs only (see Part 6 below)

-- ============================================================================
-- PART 6: Ride Offers table — new, core to two-sided marketplace
-- ============================================================================

CREATE TABLE ride_offers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ride_id UUID NOT NULL REFERENCES rides(id) ON DELETE CASCADE,
  passenger_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  driver_id UUID NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  offered_price DECIMAL(10,2) NOT NULL CHECK (offered_price > 0),
  seats_requested INTEGER NOT NULL DEFAULT 1 CHECK (seats_requested > 0),
  message TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'declined', 'expired', 'cancelled')),
  trip_id UUID REFERENCES trips(id) ON DELETE SET NULL,
  responded_at TIMESTAMP,
  expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE ride_offers ENABLE ROW LEVEL SECURITY;

-- Indexes
CREATE UNIQUE INDEX idx_ride_offers_unique_pending
  ON ride_offers(ride_id, passenger_id) WHERE status = 'pending';

CREATE INDEX idx_ride_offers_ride_id ON ride_offers(ride_id);
CREATE INDEX idx_ride_offers_passenger_id ON ride_offers(passenger_id);
CREATE INDEX idx_ride_offers_driver_id ON ride_offers(driver_id);
CREATE INDEX idx_ride_offers_status ON ride_offers(status);

-- RLS Policies
CREATE POLICY "Passengers can view their own offers" ON ride_offers
  FOR SELECT USING (auth.uid() = passenger_id);

CREATE POLICY "Drivers can view offers on their rides" ON ride_offers
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM drivers d WHERE d.id = ride_offers.driver_id AND d.user_id = auth.uid())
  );

CREATE POLICY "Passengers can create offers" ON ride_offers
  FOR INSERT WITH CHECK (
    auth.uid() = passenger_id
    AND EXISTS (SELECT 1 FROM rides r WHERE r.id = ride_offers.ride_id AND r.driver_id = ride_offers.driver_id)
  );

CREATE POLICY "Passengers can cancel their own pending offers" ON ride_offers
  FOR UPDATE USING (auth.uid() = passenger_id AND status = 'pending')
  WITH CHECK (auth.uid() = passenger_id AND status = 'cancelled');

CREATE POLICY "Drivers can decline offers on their rides" ON ride_offers
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM drivers d WHERE d.id = ride_offers.driver_id AND d.user_id = auth.uid())
    AND status = 'pending'
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM drivers d WHERE d.id = ride_offers.driver_id AND d.user_id = auth.uid())
    AND status = 'declined'
  );

-- Trigger for updated_at
CREATE TRIGGER ride_offers_updated_at
  BEFORE UPDATE ON ride_offers FOR EACH ROW
  EXECUTE FUNCTION handle_user_update();

-- NOTE: Acceptance (status = 'pending' -> 'accepted') is intentionally NOT reachable via any RLS UPDATE policy.
-- Only the accept_ride_offer() RPC (see below) can accept an offer, because it must atomically
-- touch rides.seats_available and create a trips row in the same transaction.

-- ============================================================================
-- PART 7: Atomic booking RPCs — prevent race conditions, overbooking
-- ============================================================================

-- RPC 1: book_ride_now — book a ride at the driver's listed price
CREATE OR REPLACE FUNCTION public.book_ride_now(p_ride_id UUID, p_seats INTEGER DEFAULT 1)
RETURNS trips
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_ride rides%ROWTYPE;
  v_trip trips%ROWTYPE;
  v_passenger_id UUID := auth.uid();
BEGIN
  IF v_passenger_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '28000';
  END IF;
  IF p_seats IS NULL OR p_seats < 1 THEN
    RAISE EXCEPTION 'seats must be >= 1' USING ERRCODE = '22023';
  END IF;

  -- Row-lock the ride: any concurrent caller blocks here until this tx commits/rolls back
  SELECT * INTO v_ride FROM rides WHERE id = p_ride_id AND status = 'active' FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ride not found or not active' USING ERRCODE = 'P0002';
  END IF;
  IF v_ride.seats_available < p_seats THEN
    RAISE EXCEPTION 'Not enough seats available' USING ERRCODE = 'P0001';
  END IF;
  IF EXISTS (SELECT 1 FROM drivers d WHERE d.id = v_ride.driver_id AND d.user_id = v_passenger_id) THEN
    RAISE EXCEPTION 'Drivers cannot book their own ride' USING ERRCODE = '42501';
  END IF;

  -- Decrement seats
  UPDATE rides SET seats_available = seats_available - p_seats, updated_at = CURRENT_TIMESTAMP
  WHERE id = p_ride_id;

  -- Create trip
  INSERT INTO trips (passenger_id, driver_id, ride_id, from_location, to_location,
                      departure_time, arrival_time, final_price, status)
  VALUES (v_passenger_id, v_ride.driver_id, v_ride.id, v_ride.from_location, v_ride.to_location,
          v_ride.departure_time, v_ride.arrival_time, v_ride.price_per_seat * p_seats, 'confirmed')
  RETURNING * INTO v_trip;

  RETURN v_trip;
END;
$$;

REVOKE ALL ON FUNCTION public.book_ride_now(UUID, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.book_ride_now(UUID, INTEGER) TO authenticated;

-- RPC 2: accept_ride_offer — driver accepts a passenger's offer
CREATE OR REPLACE FUNCTION public.accept_ride_offer(p_offer_id UUID)
RETURNS trips
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_offer ride_offers%ROWTYPE;
  v_ride rides%ROWTYPE;
  v_trip trips%ROWTYPE;
  v_caller UUID := auth.uid();
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '28000';
  END IF;

  -- Row-lock the offer
  SELECT * INTO v_offer FROM ride_offers WHERE id = p_offer_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Offer not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_offer.status <> 'pending' THEN
    RAISE EXCEPTION 'Offer is no longer pending' USING ERRCODE = 'P0001';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM drivers d WHERE d.id = v_offer.driver_id AND d.user_id = v_caller) THEN
    RAISE EXCEPTION 'Not authorized to accept this offer' USING ERRCODE = '42501';
  END IF;

  -- Row-lock the ride
  SELECT * INTO v_ride FROM rides WHERE id = v_offer.ride_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ride not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_ride.seats_available < v_offer.seats_requested THEN
    -- Mark offer as expired if seats ran out
    UPDATE ride_offers SET status = 'expired', responded_at = CURRENT_TIMESTAMP WHERE id = p_offer_id;
    RAISE EXCEPTION 'Not enough seats available for this offer' USING ERRCODE = 'P0001';
  END IF;

  -- Decrement seats
  UPDATE rides SET seats_available = seats_available - v_offer.seats_requested, updated_at = CURRENT_TIMESTAMP
  WHERE id = v_ride.id;

  -- Create trip at the offered price
  INSERT INTO trips (passenger_id, driver_id, ride_id, from_location, to_location,
                      departure_time, arrival_time, final_price, status)
  VALUES (v_offer.passenger_id, v_ride.driver_id, v_ride.id, v_ride.from_location, v_ride.to_location,
          v_ride.departure_time, v_ride.arrival_time, v_offer.offered_price * v_offer.seats_requested, 'confirmed')
  RETURNING * INTO v_trip;

  -- Mark offer as accepted
  UPDATE ride_offers SET status = 'accepted', responded_at = CURRENT_TIMESTAMP,
    trip_id = v_trip.id, updated_at = CURRENT_TIMESTAMP
  WHERE id = p_offer_id;

  -- Auto-expire other pending offers on this ride if it's now fully booked
  UPDATE ride_offers SET status = 'expired', responded_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
  WHERE ride_id = v_ride.id AND status = 'pending' AND id <> p_offer_id
    AND (SELECT seats_available FROM rides WHERE id = v_ride.id) <= 0;

  RETURN v_trip;
END;
$$;

REVOKE ALL ON FUNCTION public.accept_ride_offer(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_ride_offer(UUID) TO authenticated;

-- ============================================================================
-- PART 8: Realtime — enable subscriptions on critical tables
-- ============================================================================

ALTER PUBLICATION supabase_realtime ADD TABLE rides;
ALTER PUBLICATION supabase_realtime ADD TABLE ride_offers;
ALTER PUBLICATION supabase_realtime ADD TABLE trips;

-- REPLICA IDENTITY FULL so UPDATE payloads include old column values
-- Needed for driver offers inbox and passenger waiting screen to diff status changes
ALTER TABLE ride_offers REPLICA IDENTITY FULL;
ALTER TABLE rides REPLICA IDENTITY FULL;
