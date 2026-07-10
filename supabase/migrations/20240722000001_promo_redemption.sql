-- Real promo code redemption at checkout.
--
-- Prior state: `promotions` had no expiry/minimum-price fields and
-- `usage_count` was never incremented by any app code — the entire feature
-- was mocked client-side (PromoCodesScreen.tsx used a hardcoded array).
-- This migration adds the missing columns, a redemption-tracking table
-- (one redemption per user per code, independent of the admin's global
-- usage_limit), and the two RPCs the checkout flow needs.

-- ============================================================================
-- PART 1: promotions — add expiry + minimum ride price
-- ============================================================================

ALTER TABLE promotions ADD COLUMN expires_at TIMESTAMPTZ;
ALTER TABLE promotions ADD COLUMN min_ride_price DECIMAL(10,2);

-- ============================================================================
-- PART 2: promotion_redemptions — one row per (promotion, user) redemption
-- ============================================================================

CREATE TABLE promotion_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  promotion_id UUID NOT NULL REFERENCES promotions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ride_offer_id UUID REFERENCES ride_offers(id) ON DELETE SET NULL,
  discount_amount DECIMAL(10,2) NOT NULL,
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (promotion_id, user_id)
);

CREATE INDEX idx_promotion_redemptions_user_id ON promotion_redemptions(user_id);

ALTER TABLE promotion_redemptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own redemptions" ON promotion_redemptions
  FOR SELECT USING (auth.uid() = user_id);

-- Writes only ever happen inside create_ride_offer_with_payment (below),
-- running as the function owner — never directly from a client.
REVOKE INSERT, UPDATE ON promotion_redemptions FROM authenticated, anon;

-- ============================================================================
-- PART 3: ride_offers / payments — surface the applied discount
-- ============================================================================

ALTER TABLE ride_offers ADD COLUMN promo_code TEXT;
ALTER TABLE payments ADD COLUMN discount_amount DECIMAL(10,2);

-- ============================================================================
-- PART 4: validate_promo_code — service_role only
--
-- Explicit p_user_id param (not auth.uid()), matching cancel_trip_as's
-- pattern: called both from the validate-promo-code Edge Function (checkout
-- preview) and internally from create-payment-intent (actual authorization),
-- neither of which has an authenticated Postgres role to rely on auth.uid().
-- ============================================================================

CREATE OR REPLACE FUNCTION public.validate_promo_code(
  p_code TEXT,
  p_user_id UUID,
  p_ride_price DECIMAL
) RETURNS TABLE (
  valid BOOLEAN,
  reason TEXT,
  promotion_id UUID,
  discount_kind TEXT,
  discount_value DECIMAL,
  discounted_price DECIMAL
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_promo promotions%ROWTYPE;
  v_is_new_user BOOLEAN;
  v_discounted DECIMAL;
BEGIN
  SELECT * INTO v_promo FROM promotions WHERE code = upper(trim(p_code));
  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'Invalid promo code', NULL::UUID, NULL::TEXT, NULL::DECIMAL, NULL::DECIMAL;
    RETURN;
  END IF;

  IF v_promo.status <> 'active' THEN
    RETURN QUERY SELECT false, 'This code is no longer active', v_promo.id, NULL::TEXT, NULL::DECIMAL, NULL::DECIMAL;
    RETURN;
  END IF;

  IF v_promo.expires_at IS NOT NULL AND v_promo.expires_at < now() THEN
    RETURN QUERY SELECT false, 'This code has expired', v_promo.id, NULL::TEXT, NULL::DECIMAL, NULL::DECIMAL;
    RETURN;
  END IF;

  IF v_promo.usage_limit IS NOT NULL AND v_promo.usage_count >= v_promo.usage_limit THEN
    RETURN QUERY SELECT false, 'This code has reached its usage limit', v_promo.id, NULL::TEXT, NULL::DECIMAL, NULL::DECIMAL;
    RETURN;
  END IF;

  IF v_promo.min_ride_price IS NOT NULL AND p_ride_price < v_promo.min_ride_price THEN
    RETURN QUERY SELECT false,
      format('This code requires a ride of at least $%s', v_promo.min_ride_price),
      v_promo.id, NULL::TEXT, NULL::DECIMAL, NULL::DECIMAL;
    RETURN;
  END IF;

  IF v_promo.audience = 'drivers' THEN
    RETURN QUERY SELECT false, 'This code is not valid for passengers', v_promo.id, NULL::TEXT, NULL::DECIMAL, NULL::DECIMAL;
    RETURN;
  END IF;

  IF v_promo.audience = 'new_users' THEN
    SELECT NOT EXISTS (
      SELECT 1 FROM trips WHERE passenger_id = p_user_id AND status = 'completed'
    ) INTO v_is_new_user;
    IF NOT v_is_new_user THEN
      RETURN QUERY SELECT false, 'This code is only valid for new users', v_promo.id, NULL::TEXT, NULL::DECIMAL, NULL::DECIMAL;
      RETURN;
    END IF;
  END IF;

  IF EXISTS (SELECT 1 FROM promotion_redemptions WHERE promotion_id = v_promo.id AND user_id = p_user_id) THEN
    RETURN QUERY SELECT false, 'You have already used this code', v_promo.id, NULL::TEXT, NULL::DECIMAL, NULL::DECIMAL;
    RETURN;
  END IF;

  IF v_promo.discount_kind = 'percent' THEN
    v_discounted := p_ride_price * (1 - v_promo.discount_value / 100);
  ELSE
    v_discounted := p_ride_price - v_promo.discount_value;
  END IF;
  IF v_discounted < 0 THEN
    v_discounted := 0;
  END IF;

  RETURN QUERY SELECT true, NULL::TEXT, v_promo.id, v_promo.discount_kind, v_promo.discount_value, ROUND(v_discounted, 2);
END;
$$;

REVOKE ALL ON FUNCTION public.validate_promo_code(TEXT, UUID, DECIMAL) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.validate_promo_code(TEXT, UUID, DECIMAL) TO service_role;

-- ============================================================================
-- PART 5: list_active_promotions — auth.uid()-scoped, client-callable
-- ============================================================================

CREATE OR REPLACE FUNCTION public.list_active_promotions()
RETURNS SETOF promotions
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_is_new_user BOOLEAN;
BEGIN
  SELECT NOT EXISTS (
    SELECT 1 FROM trips WHERE passenger_id = auth.uid() AND status = 'completed'
  ) INTO v_is_new_user;

  RETURN QUERY
  SELECT p.* FROM promotions p
  WHERE p.status = 'active'
    AND (p.expires_at IS NULL OR p.expires_at > now())
    AND (p.usage_limit IS NULL OR p.usage_count < p.usage_limit)
    AND p.audience <> 'drivers'
    AND (p.audience <> 'new_users' OR v_is_new_user)
    AND NOT EXISTS (
      SELECT 1 FROM promotion_redemptions r WHERE r.promotion_id = p.id AND r.user_id = auth.uid()
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.list_active_promotions() TO authenticated;

-- ============================================================================
-- PART 6: create_ride_offer_with_payment — extend with optional promo params
--
-- Replaces the 8-arg version from 20240708000001_stripe_payments.sql with an
-- 11-arg version (3 new trailing optional params, so the old signature is a
-- distinct overload and must be dropped explicitly rather than silently
-- shadowed). Records the redemption here — when a real booking request is
-- created — not at intent-creation time, which could be abandoned.
-- ============================================================================

DROP FUNCTION IF EXISTS public.create_ride_offer_with_payment(UUID, UUID, UUID, DECIMAL, INTEGER, TEXT, TEXT, DECIMAL);

CREATE OR REPLACE FUNCTION public.create_ride_offer_with_payment(
  p_ride_id UUID,
  p_passenger_user_id UUID,
  p_driver_id UUID,
  p_offered_price DECIMAL,
  p_seats_requested INTEGER,
  p_message TEXT,
  p_stripe_payment_intent_id TEXT,
  p_amount DECIMAL,
  p_promo_code TEXT DEFAULT NULL,
  p_promotion_id UUID DEFAULT NULL,
  p_discount_amount DECIMAL DEFAULT NULL
) RETURNS ride_offers
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_ride rides%ROWTYPE;
  v_offer ride_offers%ROWTYPE;
BEGIN
  SELECT * INTO v_ride FROM rides WHERE id = p_ride_id AND status = 'active';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ride not found or not active' USING ERRCODE = 'P0002';
  END IF;
  IF v_ride.seats_available < 1 THEN
    RAISE EXCEPTION 'This ride has no seats available' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO ride_offers (ride_id, passenger_id, driver_id, offered_price, seats_requested, message, status, promo_code)
  VALUES (p_ride_id, p_passenger_user_id, p_driver_id, p_offered_price, p_seats_requested, p_message, 'pending', p_promo_code)
  RETURNING * INTO v_offer;

  INSERT INTO payments (ride_offer_id, passenger_id, stripe_payment_intent_id, amount, status, discount_amount)
  VALUES (v_offer.id, p_passenger_user_id, p_stripe_payment_intent_id, p_amount, 'requires_capture', p_discount_amount);

  IF p_promotion_id IS NOT NULL THEN
    INSERT INTO promotion_redemptions (promotion_id, user_id, ride_offer_id, discount_amount)
    VALUES (p_promotion_id, p_passenger_user_id, v_offer.id, COALESCE(p_discount_amount, 0))
    ON CONFLICT (promotion_id, user_id) DO NOTHING;

    IF FOUND THEN
      UPDATE promotions SET usage_count = usage_count + 1 WHERE id = p_promotion_id;
    END IF;
  END IF;

  RETURN v_offer;
END;
$$;

REVOKE ALL ON FUNCTION public.create_ride_offer_with_payment(UUID, UUID, UUID, DECIMAL, INTEGER, TEXT, TEXT, DECIMAL, TEXT, UUID, DECIMAL) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.create_ride_offer_with_payment(UUID, UUID, UUID, DECIMAL, INTEGER, TEXT, TEXT, DECIMAL, TEXT, UUID, DECIMAL) TO service_role;
