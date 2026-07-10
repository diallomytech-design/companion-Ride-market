-- Overnight performance pass, part 1: missing indexes + a non-sargable join
-- fix in the live dashboard's most expensive (and most frequently polled) RPC.
--
-- Missing indexes confirmed absent via a full audit of every WHERE/JOIN/ORDER
-- BY clause across the admin API routes and RPCs:
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at);
CREATE INDEX IF NOT EXISTS idx_trips_departure_time ON trips(departure_time);
CREATE INDEX IF NOT EXISTS idx_rides_departure_time ON rides(departure_time);
CREATE INDEX IF NOT EXISTS idx_driver_reviews_created_at ON driver_reviews(created_at);
CREATE INDEX IF NOT EXISTS idx_passenger_reviews_created_at ON passenger_reviews(created_at);
CREATE INDEX IF NOT EXISTS idx_trips_updated_at ON trips(updated_at);

-- admin_dashboard_stats() is polled every 15s from the live dashboard
-- (apps/admin/src/app/(protected)/page.tsx via useAutoRefresh) and, until
-- now, joined users/drivers/trips/support_tickets/payments to a 14-day
-- generate_series via `x.created_at::date = days.day` — a cast on the
-- indexed column, which Postgres cannot use a plain btree index for, so
-- every one of these was a sequential scan on every poll regardless of the
-- indexes added above. Rewritten as a sargable range condition
-- (`created_at >= day AND created_at < day + interval '1 day'`) so the
-- indexes above are actually usable. Logic/output is otherwise identical to
-- 20240712000004_fix_trips_chart_completed_only.sql.
CREATE OR REPLACE FUNCTION admin_dashboard_stats()
RETURNS JSON
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
WITH days AS (
  SELECT gs::date AS day, (current_date - gs::date) AS days_ago
  FROM generate_series(current_date - INTERVAL '13 days', current_date, INTERVAL '1 day') AS gs
),
user_daily AS (
  SELECT days.day, days.days_ago, count(u.id) AS cnt
  FROM days LEFT JOIN users u ON u.created_at >= days.day AND u.created_at < days.day + INTERVAL '1 day'
  GROUP BY days.day, days.days_ago
),
driver_daily AS (
  SELECT days.day, days.days_ago, count(dr.id) AS cnt
  FROM days LEFT JOIN drivers dr ON dr.created_at >= days.day AND dr.created_at < days.day + INTERVAL '1 day'
  GROUP BY days.day, days.days_ago
),
trip_completed_daily AS (
  SELECT days.day, days.days_ago, count(t.id) AS cnt
  FROM days LEFT JOIN trips t
    ON t.created_at >= days.day AND t.created_at < days.day + INTERVAL '1 day' AND t.status = 'completed'
  GROUP BY days.day, days.days_ago
),
ticket_daily AS (
  SELECT days.day, days.days_ago, count(tk.id) AS cnt
  FROM days LEFT JOIN support_tickets tk
    ON tk.created_at >= days.day AND tk.created_at < days.day + INTERVAL '1 day'
  GROUP BY days.day, days.days_ago
),
payment_daily AS (
  SELECT days.day, days.days_ago,
    COALESCE(sum(p.amount) FILTER (WHERE p.status = 'captured'), 0) AS amt
  FROM days LEFT JOIN payments p
    ON p.created_at >= days.day AND p.created_at < days.day + INTERVAL '1 day'
  GROUP BY days.day, days.days_ago
),
trend AS (
  SELECT 'users' AS metric,
    (SELECT json_agg(cnt ORDER BY days_ago DESC) FROM user_daily WHERE days_ago <= 6) AS sparkline,
    (SELECT COALESCE(sum(cnt), 0) FROM user_daily WHERE days_ago <= 6) AS this_week,
    (SELECT COALESCE(sum(cnt), 0) FROM user_daily WHERE days_ago BETWEEN 7 AND 13) AS prev_week
  UNION ALL
  SELECT 'drivers',
    (SELECT json_agg(cnt ORDER BY days_ago DESC) FROM driver_daily WHERE days_ago <= 6),
    (SELECT COALESCE(sum(cnt), 0) FROM driver_daily WHERE days_ago <= 6),
    (SELECT COALESCE(sum(cnt), 0) FROM driver_daily WHERE days_ago BETWEEN 7 AND 13)
  UNION ALL
  SELECT 'trips',
    (SELECT json_agg(cnt ORDER BY days_ago DESC) FROM trip_completed_daily WHERE days_ago <= 6),
    (SELECT COALESCE(sum(cnt), 0) FROM trip_completed_daily WHERE days_ago <= 6),
    (SELECT COALESCE(sum(cnt), 0) FROM trip_completed_daily WHERE days_ago BETWEEN 7 AND 13)
  UNION ALL
  SELECT 'tickets',
    (SELECT json_agg(cnt ORDER BY days_ago DESC) FROM ticket_daily WHERE days_ago <= 6),
    (SELECT COALESCE(sum(cnt), 0) FROM ticket_daily WHERE days_ago <= 6),
    (SELECT COALESCE(sum(cnt), 0) FROM ticket_daily WHERE days_ago BETWEEN 7 AND 13)
  UNION ALL
  SELECT 'revenue',
    (SELECT json_agg(amt ORDER BY days_ago DESC) FROM payment_daily WHERE days_ago <= 6),
    (SELECT COALESCE(sum(amt), 0) FROM payment_daily WHERE days_ago <= 6),
    (SELECT COALESCE(sum(amt), 0) FROM payment_daily WHERE days_ago BETWEEN 7 AND 13)
),
scalars AS (
  SELECT
    (SELECT count(*) FROM users) AS total_users,
    (SELECT count(*) FROM drivers) AS total_drivers,
    (SELECT count(*) FROM drivers WHERE verified = false) AS pending_verifications,
    (SELECT count(*) FROM trips WHERE status IN ('accepted', 'in_progress')) AS active_trips,
    (SELECT count(*) FROM trips WHERE status = 'completed') AS completed_trips,
    (SELECT count(*) FROM trips WHERE status = 'cancelled' AND updated_at >= date_trunc('day', now())) AS cancelled_today,
    (SELECT count(*) FROM ride_offers WHERE created_at >= date_trunc('day', now())) AS todays_bookings,
    (SELECT count(*) FROM support_tickets WHERE status IN ('open', 'in_progress')) AS open_tickets,
    (SELECT COALESCE(sum(amount), 0) FROM payments WHERE status = 'captured') AS total_revenue
),
revenue_chart AS (
  SELECT json_agg(json_build_object('day', to_char(day, 'Dy'), 'value', round(amt::numeric, 2)) ORDER BY days_ago DESC) AS series
  FROM payment_daily WHERE days_ago <= 6
),
trips_chart AS (
  SELECT json_agg(json_build_object('day', to_char(day, 'Dy'), 'value', cnt) ORDER BY days_ago DESC) AS series
  FROM trip_completed_daily WHERE days_ago <= 6
),
trend_json AS (
  SELECT metric, json_build_object(
    'sparkline', sparkline,
    'delta', CASE
      WHEN prev_week = 0 THEN (CASE WHEN this_week > 0 THEN 100 ELSE 0 END)
      ELSE round(((this_week - prev_week)::numeric / prev_week) * 100, 1)
    END
  ) AS payload
  FROM trend
)
SELECT json_build_object(
  'totalUsers', s.total_users,
  'totalUsersTrend', (SELECT payload FROM trend_json WHERE metric = 'users'),
  'totalDrivers', s.total_drivers,
  'totalDriversTrend', (SELECT payload FROM trend_json WHERE metric = 'drivers'),
  'totalPassengers', s.total_users - s.total_drivers,
  'totalPassengersTrend', (SELECT payload FROM trend_json WHERE metric = 'users'),
  'activeTrips', s.active_trips,
  'completedTrips', s.completed_trips,
  'completedTripsTrend', (SELECT payload FROM trend_json WHERE metric = 'trips'),
  'totalRevenue', s.total_revenue,
  'totalRevenueTrend', (SELECT payload FROM trend_json WHERE metric = 'revenue'),
  'pendingVerifications', s.pending_verifications,
  'openTickets', s.open_tickets,
  'openTicketsTrend', (SELECT payload FROM trend_json WHERE metric = 'tickets'),
  'cancelledToday', s.cancelled_today,
  'todaysBookings', s.todays_bookings,
  'revenueByDay', (SELECT series FROM revenue_chart),
  'tripsByDay', (SELECT series FROM trips_chart)
)
FROM scalars s;
$$;

REVOKE ALL ON FUNCTION admin_dashboard_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION admin_dashboard_stats() TO service_role;
