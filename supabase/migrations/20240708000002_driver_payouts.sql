-- Driver cashout via Stripe Connect.
--
-- Ground truth for "how much is owed": payments.status='captured', joined
-- through ride_offers.trip_id to trips.status='completed' — not
-- trips.final_price directly. final_price is the agreed price at
-- trip-creation time; payments.amount is the only value that asserts real
-- money is actually sitting in the platform's Stripe balance ready to
-- transfer out. They match today by construction, but the join is the
-- correct source of truth.
--
-- This migration only adds new, additive capability: a stripe_account_id on
-- drivers, a payouts ledger, and two SECURITY DEFINER functions. It never
-- writes to payments/ride_offers/trips and does not touch anything from
-- 20240708000001_stripe_payments.sql.

ALTER TABLE drivers ADD COLUMN stripe_account_id TEXT;

CREATE TABLE payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  stripe_transfer_id TEXT,
  amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_payouts_driver_id ON payouts(driver_id);

ALTER TABLE payouts ENABLE ROW LEVEL SECURITY;

-- drivers has "Anyone can view driver profiles" FOR SELECT USING (true), so
-- this EXISTS subquery is safe — no recursion risk (unlike the historical
-- `trips` RLS bug elsewhere in this project).
CREATE POLICY "Driver can view own payouts" ON payouts
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM drivers d WHERE d.id = payouts.driver_id AND d.user_id = auth.uid())
  );

REVOKE INSERT, UPDATE, DELETE ON payouts FROM authenticated, anon;

-- Read-only balance calc, reused by both the status-check Edge Function and
-- the atomic claim below so the two can never drift.
CREATE OR REPLACE FUNCTION public.get_driver_available_balance(p_driver_id UUID)
RETURNS DECIMAL
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT
    COALESCE((
      SELECT SUM(p.amount)
      FROM payments p
      JOIN ride_offers ro ON ro.id = p.ride_offer_id
      JOIN trips t ON t.id = ro.trip_id
      WHERE t.driver_id = p_driver_id
        AND t.status = 'completed'
        AND p.status = 'captured'
    ), 0)
    -
    COALESCE((
      SELECT SUM(amount) FROM payouts
      WHERE driver_id = p_driver_id AND status IN ('pending', 'paid')
    ), 0);
$$;

REVOKE ALL ON FUNCTION public.get_driver_available_balance(UUID) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_driver_available_balance(UUID) TO service_role;

-- Atomic full-balance claim. The advisory lock is required because reading
-- the available balance and inserting the new payouts row are two separate
-- steps, not atomic against a second concurrent call (double-tap, a client
-- retry, or two devices) — without it, both calls could read the same
-- pre-claim balance before either commits, jointly overclaiming the
-- driver's real captured earnings. Transaction-scoped (_xact_), so it
-- releases automatically on commit or rollback.
CREATE OR REPLACE FUNCTION public.create_driver_payout(p_driver_id UUID)
RETURNS payouts
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_available DECIMAL;
  v_payout payouts%ROWTYPE;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext(p_driver_id::text));

  v_available := get_driver_available_balance(p_driver_id);

  IF v_available <= 0 THEN
    RAISE EXCEPTION 'no_balance_available' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO payouts (driver_id, amount, status)
  VALUES (p_driver_id, v_available, 'pending')
  RETURNING * INTO v_payout;

  RETURN v_payout;
END;
$$;

REVOKE ALL ON FUNCTION public.create_driver_payout(UUID) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.create_driver_payout(UUID) TO service_role;
