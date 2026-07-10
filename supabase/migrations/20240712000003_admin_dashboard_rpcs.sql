-- Admin dashboard/analytics aggregation moved server-side. Both routes
-- previously pulled entire users/payments/trips/drivers/support_tickets
-- tables into Node on every page load and did day/month bucketing, city
-- grouping, and rating-band classification in JS. These RPCs replicate the
-- exact same bucketing logic (see apps/admin/src/app/api/dashboard/stats and
-- api/analytics route.ts, prior to this change) directly in Postgres.
--
-- Admin-only, service-role-backed routes — no auth.uid() filtering needed,
-- EXECUTE is restricted to service_role only.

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
  FROM days LEFT JOIN users u ON u.created_at::date = days.day
  GROUP BY days.day, days.days_ago
),
driver_daily AS (
  SELECT days.day, days.days_ago, count(dr.id) AS cnt
  FROM days LEFT JOIN drivers dr ON dr.created_at::date = days.day
  GROUP BY days.day, days.days_ago
),
trip_completed_daily AS (
  SELECT days.day, days.days_ago, count(t.id) AS cnt
  FROM days LEFT JOIN trips t ON t.created_at::date = days.day AND t.status = 'completed'
  GROUP BY days.day, days.days_ago
),
trip_all_daily AS (
  SELECT days.day, days.days_ago, count(t.id) AS cnt
  FROM days LEFT JOIN trips t ON t.created_at::date = days.day
  GROUP BY days.day, days.days_ago
),
ticket_daily AS (
  SELECT days.day, days.days_ago, count(tk.id) AS cnt
  FROM days LEFT JOIN support_tickets tk ON tk.created_at::date = days.day
  GROUP BY days.day, days.days_ago
),
payment_daily AS (
  SELECT days.day, days.days_ago,
    COALESCE(sum(p.amount) FILTER (WHERE p.status = 'captured'), 0) AS amt
  FROM days LEFT JOIN payments p ON p.created_at::date = days.day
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
  FROM trip_all_daily WHERE days_ago <= 6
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

CREATE OR REPLACE FUNCTION admin_analytics_data()
RETURNS JSON
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
WITH months AS (
  SELECT date_trunc('month', gs)::date AS month_start
  FROM generate_series(date_trunc('month', current_date) - INTERVAL '5 months', date_trunc('month', current_date), INTERVAL '1 month') AS gs
),
user_growth AS (
  SELECT month_start, to_char(month_start, 'Mon') AS label,
    (SELECT count(*) FROM users u WHERE u.created_at < months.month_start + INTERVAL '1 month') AS value
  FROM months
),
revenue_growth AS (
  SELECT month_start, to_char(month_start, 'Mon') AS label,
    COALESCE((
      SELECT round(sum(p.amount)::numeric, 2) FROM payments p
      WHERE p.status = 'captured' AND p.created_at >= months.month_start AND p.created_at < months.month_start + INTERVAL '1 month'
    ), 0) AS value
  FROM months
),
top_cities AS (
  SELECT COALESCE(NULLIF(trim(split_part(from_location, ',', 1)), ''), 'Unknown') AS city, count(*) AS cnt
  FROM trips
  GROUP BY city
  ORDER BY count(*) DESC
  LIMIT 5
),
hour_buckets AS (
  SELECT * FROM (VALUES (6), (8), (10), (12), (14), (16), (18), (20), (22)) AS h(hour_start)
),
peak_hours AS (
  SELECT hour_start,
    CASE WHEN hour_start = 0 THEN '12AM'
         WHEN hour_start < 12 THEN hour_start || 'AM'
         WHEN hour_start = 12 THEN '12PM'
         ELSE (hour_start - 12) || 'PM' END AS label,
    (SELECT count(*) FROM trips t WHERE t.departure_time IS NOT NULL
       AND extract(hour FROM t.departure_time) >= hb.hour_start
       AND extract(hour FROM t.departure_time) < hb.hour_start + 2) AS value
  FROM hour_buckets hb
),
driver_bands AS (
  SELECT * FROM (VALUES
    ('Excellent (4.5+)', 4.5, 5.01),
    ('Good (3.5-4.49)', 3.5, 4.5),
    ('Average (2.5-3.49)', 2.5, 3.5),
    ('Needs Improvement (<2.5)', 0, 2.5)
  ) AS b(name, min_rating, max_rating)
),
driver_performance AS (
  SELECT name,
    (SELECT count(*) FROM drivers d WHERE d.rating >= b.min_rating AND d.rating < b.max_rating) AS value
  FROM driver_bands b
),
weeks AS (
  SELECT gs::date AS week_start, row_number() OVER (ORDER BY gs) AS week_num
  FROM generate_series(current_date - INTERVAL '42 days', current_date - INTERVAL '7 days', INTERVAL '7 days') AS gs
),
passenger_retention AS (
  SELECT week_num, 'W' || week_num AS label,
    (SELECT CASE WHEN count(*) = 0 THEN 0
       ELSE round((count(*) FILTER (WHERE completed_count > 1))::numeric / count(*) * 100, 1) END
     FROM (
       SELECT u.id, (SELECT count(*) FROM trips t WHERE t.passenger_id = u.id AND t.status = 'completed') AS completed_count
       FROM users u
       WHERE u.created_at >= weeks.week_start AND u.created_at < weeks.week_start + INTERVAL '7 days'
     ) cohort
    ) AS value
  FROM weeks
)
SELECT json_build_object(
  'userGrowth', (SELECT json_agg(json_build_object('month', label, 'value', value) ORDER BY month_start) FROM user_growth),
  'revenueGrowth', (SELECT json_agg(json_build_object('month', label, 'value', value) ORDER BY month_start) FROM revenue_growth),
  'topCities', (SELECT json_agg(json_build_object('city', city, 'count', cnt) ORDER BY cnt DESC) FROM top_cities),
  'peakHours', (SELECT json_agg(json_build_object('hour', label, 'value', value) ORDER BY hour_start) FROM peak_hours),
  'driverPerformance', (SELECT json_agg(json_build_object('name', name, 'value', value)) FROM driver_performance),
  'passengerRetention', (SELECT json_agg(json_build_object('week', label, 'value', value) ORDER BY week_num) FROM passenger_retention)
);
$$;

REVOKE ALL ON FUNCTION admin_analytics_data() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION admin_analytics_data() TO service_role;
