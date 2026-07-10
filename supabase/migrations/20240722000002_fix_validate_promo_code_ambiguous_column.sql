-- Fix: validate_promo_code's RETURNS TABLE(..., promotion_id UUID, ...) declares
-- an OUT parameter named `promotion_id`, which is in scope as a PL/pgSQL
-- variable throughout the function body — including inside the
-- `promotion_redemptions` EXISTS subquery, where the table also has an
-- unqualified `promotion_id` column. Postgres can't tell which one is meant
-- ("column reference \"promotion_id\" is ambiguous", SQLSTATE 42702), which
-- broke every call that reached that check (i.e. every otherwise-valid code).
-- Fix: qualify the column reference with the table name.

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

  IF EXISTS (
    SELECT 1 FROM promotion_redemptions pr
    WHERE pr.promotion_id = v_promo.id AND pr.user_id = p_user_id
  ) THEN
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
