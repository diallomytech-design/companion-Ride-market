-- Companion Ride App - Supabase Schema

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Users Table
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  first_name TEXT,
  last_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Enable RLS for users
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON users
  FOR UPDATE USING (auth.uid() = id);

-- Drivers Table
CREATE TABLE drivers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  vehicle_type TEXT NOT NULL,
  license_plate TEXT UNIQUE NOT NULL,
  car_image_url TEXT,
  rating DECIMAL(3,1) DEFAULT 5.0,
  total_trips INTEGER DEFAULT 0,
  years_active INTEGER DEFAULT 0,
  acceptance_rate DECIMAL(5,2) DEFAULT 100,
  cancellation_rate DECIMAL(5,2) DEFAULT 0,
  completion_rate DECIMAL(5,2) DEFAULT 100,
  verified BOOLEAN DEFAULT FALSE,
  background_checked BOOLEAN DEFAULT FALSE,
  insurance_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view driver profiles" ON drivers
  FOR SELECT USING (true);

-- Ride Preferences Table
CREATE TABLE ride_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  music_preference TEXT DEFAULT 'normal',
  temperature_preference TEXT DEFAULT 'normal',
  conversation_level TEXT DEFAULT 'normal',
  window_preference TEXT DEFAULT 'closed',
  route_preference TEXT DEFAULT 'fastest',
  smoking_policy TEXT DEFAULT 'no_smoking',
  pet_friendly BOOLEAN DEFAULT FALSE,
  food_and_drinks BOOLEAN DEFAULT TRUE,
  alongside_other_passengers BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE ride_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own preferences" ON ride_preferences
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own preferences" ON ride_preferences
  FOR UPDATE USING (auth.uid() = user_id);

-- Rides Table
CREATE TABLE rides (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id UUID NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  from_location TEXT NOT NULL,
  to_location TEXT NOT NULL,
  departure_time TIMESTAMP NOT NULL,
  arrival_time TIMESTAMP NOT NULL,
  distance DECIMAL(10,2),
  duration INTEGER,
  base_price DECIMAL(10,2) NOT NULL,
  price_per_seat DECIMAL(10,2) NOT NULL,
  seats_available INTEGER NOT NULL,
  comfort_level TEXT DEFAULT 'economy',
  amenities TEXT[] DEFAULT '{}',
  stops INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE rides ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view available rides" ON rides
  FOR SELECT USING (seats_available > 0);

-- Trips Table
CREATE TABLE trips (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  passenger_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  driver_id UUID NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  ride_id UUID NOT NULL REFERENCES rides(id) ON DELETE CASCADE,
  from_location TEXT NOT NULL,
  to_location TEXT NOT NULL,
  departure_time TIMESTAMP,
  arrival_time TIMESTAMP,
  final_price DECIMAL(10,2) NOT NULL,
  status TEXT DEFAULT 'pending',
  rating INTEGER,
  review TEXT,
  expense_category TEXT DEFAULT 'personal',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE trips ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own trips" ON trips
  FOR SELECT USING (auth.uid() = passenger_id OR auth.uid() = driver_id);

CREATE POLICY "Passengers can update their own trips" ON trips
  FOR UPDATE USING (auth.uid() = passenger_id);

-- Driver Reviews Table
CREATE TABLE driver_reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id UUID NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  passenger_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  text TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE driver_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view driver reviews" ON driver_reviews
  FOR SELECT USING (true);

CREATE POLICY "Users can insert their own reviews" ON driver_reviews
  FOR INSERT WITH CHECK (auth.uid() = passenger_id);

-- Indexes for Performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_drivers_user_id ON drivers(user_id);
CREATE INDEX idx_rides_driver_id ON rides(driver_id);
CREATE INDEX idx_rides_location ON rides(from_location, to_location);
CREATE INDEX idx_trips_passenger_id ON trips(passenger_id);
CREATE INDEX idx_trips_driver_id ON trips(driver_id);
CREATE INDEX idx_trips_status ON trips(status);
CREATE INDEX idx_driver_reviews_driver_id ON driver_reviews(driver_id);

-- Functions & Triggers
CREATE OR REPLACE FUNCTION handle_user_update()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION handle_user_update();

CREATE TRIGGER drivers_updated_at
  BEFORE UPDATE ON drivers
  FOR EACH ROW
  EXECUTE FUNCTION handle_user_update();

CREATE TRIGGER rides_updated_at
  BEFORE UPDATE ON rides
  FOR EACH ROW
  EXECUTE FUNCTION handle_user_update();

CREATE TRIGGER trips_updated_at
  BEFORE UPDATE ON trips
  FOR EACH ROW
  EXECUTE FUNCTION handle_user_update();

CREATE TRIGGER ride_preferences_updated_at
  BEFORE UPDATE ON ride_preferences
  FOR EACH ROW
  EXECUTE FUNCTION handle_user_update();

-- Sample Data (Optional - remove for production)
-- INSERT INTO users (id, email, phone, first_name, last_name) VALUES
-- ('00000000-0000-0000-0000-000000000001', 'driver@example.com', '+1234567890', 'Maria', 'Lopez');
