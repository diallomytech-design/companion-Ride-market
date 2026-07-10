-- Admin dashboard redesign: real backend for reference-only features
-- (Support Tickets, Promotions, Platform Settings, bidirectional Reviews)

-- ============================================================================
-- Support Tickets
-- ============================================================================

CREATE TABLE support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID REFERENCES users(id) ON DELETE SET NULL,
  subject TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'other' CHECK (category IN ('payment', 'safety', 'technical', 'other')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_support_tickets_status ON support_tickets(status);
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
-- Admin-only: no authenticated/anon policies granted. All access goes through
-- the admin app's service-role API routes, matching this project's established
-- convention for admin-managed tables.

-- ============================================================================
-- Promotions
-- ============================================================================

CREATE TABLE promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('coupon', 'passenger_discount', 'driver_bonus', 'referral')),
  discount_kind TEXT NOT NULL CHECK (discount_kind IN ('percent', 'fixed')),
  discount_value DECIMAL(10,2) NOT NULL CHECK (discount_value > 0),
  usage_count INTEGER NOT NULL DEFAULT 0,
  usage_limit INTEGER,
  audience TEXT NOT NULL DEFAULT 'all' CHECK (audience IN ('all', 'new_users', 'drivers', 'passengers')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'expired')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE promotions ENABLE ROW LEVEL SECURITY;
-- Admin-only, same rationale as support_tickets.

-- ============================================================================
-- Platform Settings (singleton row)
-- ============================================================================

CREATE TABLE platform_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  platform_fee_pct DECIMAL(5,2) NOT NULL DEFAULT 15,
  min_ride_price DECIMAL(10,2) NOT NULL DEFAULT 5,
  max_ride_price DECIMAL(10,2) NOT NULL DEFAULT 500,
  free_cancellation_window_min INTEGER NOT NULL DEFAULT 5,
  cancellation_fee DECIMAL(10,2) NOT NULL DEFAULT 3,
  support_email TEXT,
  terms_url TEXT,
  privacy_url TEXT,
  maintenance_mode BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO platform_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

ALTER TABLE platform_settings ENABLE ROW LEVEL SECURITY;
-- Admin-only, same rationale as support_tickets.

-- ============================================================================
-- Passenger Reviews (mirrors driver_reviews, but reversed: driver reviews passenger)
-- ============================================================================

CREATE TABLE passenger_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  passenger_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  text TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'flagged')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_passenger_reviews_passenger_id ON passenger_reviews(passenger_id);
ALTER TABLE passenger_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view passenger reviews" ON passenger_reviews
  FOR SELECT USING (true);

CREATE POLICY "Drivers can insert their own reviews" ON passenger_reviews
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM drivers d WHERE d.id = passenger_reviews.driver_id AND d.user_id = auth.uid())
  );

-- Moderation column on the existing driver_reviews table (Reviews admin page
-- needs something real to flag/unflag). Additive only — no changes to the
-- existing SELECT/INSERT policies on driver_reviews.
ALTER TABLE driver_reviews ADD COLUMN status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'flagged'));
