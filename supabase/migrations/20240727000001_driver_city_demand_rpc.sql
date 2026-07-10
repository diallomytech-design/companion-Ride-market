-- Driver-facing city demand: lets the driver app show a "Hot Cities Right
-- Now" ranked list on the home screen, scoped to the app's three launch
-- markets (New Jersey, New York, and Philadelphia specifically — not the
-- rest of Pennsylvania). Same city/state parsing and market scope as
-- admin_ride_request_heatmap() (20240723000001_admin_ride_request_heatmap_rpc.sql),
-- which is service_role-only and therefore not callable from the driver
-- mobile app directly — this is a separate, authenticated-grantable RPC
-- rather than widening that one's grants.
--
-- Unlike the admin RPC (all-time, for internal analytics), this is windowed
-- to the last 14 days so a city with an old demand spike doesn't stay
-- "hot" forever on a driver-facing "right now" card.
--
-- Demand isn't per-driver data (every driver sees the same counts, nothing
-- sensitive), so no auth.uid() scoping is needed inside the query itself —
-- just GRANT EXECUTE TO authenticated, following the same convention as
-- other zero-argument driver-callable RPCs (see get_driver_incoming_offers()
-- in 20240713000003_driver_incoming_offers_rpc.sql).

CREATE OR REPLACE FUNCTION public.get_driver_city_demand()
RETURNS TABLE (city TEXT, state TEXT, request_count BIGINT)
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE AS $$
  WITH parsed AS (
    SELECT
      trim(split_part(r.from_location, ',', 1)) AS city,
      upper(trim(split_part(r.from_location, ',', 2))) AS state,
      o.created_at
    FROM ride_offers o
    JOIN rides r ON r.id = o.ride_id
  )
  SELECT city, state, count(*) AS request_count
  FROM parsed
  WHERE (state = 'NJ' OR state = 'NY' OR (state = 'PA' AND city = 'Philadelphia'))
    AND created_at >= now() - interval '14 days'
  GROUP BY city, state
  ORDER BY request_count DESC;
$$;

-- REVOKE from PUBLIC alone is not enough on this project: schema-level
-- default privileges separately grant EXECUTE on new public-schema
-- functions directly to anon/authenticated/service_role at creation time,
-- and those direct grants survive a PUBLIC-only revoke. Must revoke from
-- anon explicitly too (matches admin_ride_request_heatmap's own
-- REVOKE ... FROM PUBLIC, authenticated, anon pattern) — confirmed by
-- querying has_function_privilege() against a first draft of this migration
-- that omitted it and left anon with EXECUTE.
REVOKE ALL ON FUNCTION public.get_driver_city_demand() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_driver_city_demand() TO authenticated;
