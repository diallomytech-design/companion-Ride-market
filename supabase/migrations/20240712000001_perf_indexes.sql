-- Performance: indexes on columns filtered/sorted on every dashboard, analytics,
-- and admin list-page load. None of these existed before, so those queries were
-- doing full sequential scans on every request.

CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at);

CREATE INDEX IF NOT EXISTS idx_payouts_status ON payouts(status);
CREATE INDEX IF NOT EXISTS idx_payouts_created_at ON payouts(created_at);

CREATE INDEX IF NOT EXISTS idx_drivers_verified ON drivers(verified);
CREATE INDEX IF NOT EXISTS idx_drivers_created_at ON drivers(created_at);

CREATE INDEX IF NOT EXISTS idx_ride_offers_created_at ON ride_offers(created_at);

CREATE INDEX IF NOT EXISTS idx_support_tickets_created_at ON support_tickets(created_at);

CREATE INDEX IF NOT EXISTS idx_promotions_created_at ON promotions(created_at);

CREATE INDEX IF NOT EXISTS idx_trips_created_at ON trips(created_at);
