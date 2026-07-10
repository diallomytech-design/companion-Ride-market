-- Admin dashboard heat map: ride-request density by area, restricted to the
-- app's three launch markets (New Jersey, New York, and Philadelphia
-- specifically — not the rest of Pennsylvania).
--
-- "Ride request" = ride_offers rows (this codebase's own term — see the
-- "New Ride Request" push notification in confirm-ride-offer), including
-- every status (pending/accepted/declined/expired/cancelled/payment_failed),
-- since this represents rider demand by area, not just successful bookings.
-- ride_offers has no location column of its own, so it's joined to its
-- parent rides row for from_location.
--
-- Same city/state parsing approach as admin_analytics_data()'s "Top Cities"
-- query (20240712000003_admin_dashboard_rpcs.sql), extended with a state
-- column and a hard scope filter. from_location is a free-text "City, ST"
-- string (see rides.from_location), not structured/geocoded data.
--
-- p_hour (0-23, Eastern time) lets the admin dashboard's hour-of-day slider
-- filter to a specific hour; NULL (default) means "all day". All three
-- markets are Eastern, so created_at (naive, written as CURRENT_TIMESTAMP on
-- a UTC Postgres server) is interpreted as UTC and converted to
-- America/New_York before extracting the hour.

CREATE OR REPLACE FUNCTION public.admin_ride_request_heatmap(p_hour INTEGER DEFAULT NULL)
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
    AND (
      p_hour IS NULL
      OR EXTRACT(HOUR FROM (created_at AT TIME ZONE 'UTC' AT TIME ZONE 'America/New_York')) = p_hour
    )
  GROUP BY city, state
  ORDER BY request_count DESC;
$$;

REVOKE ALL ON FUNCTION public.admin_ride_request_heatmap(INTEGER) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.admin_ride_request_heatmap(INTEGER) TO service_role;
