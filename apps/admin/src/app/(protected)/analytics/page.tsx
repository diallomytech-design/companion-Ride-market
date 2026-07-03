import React from 'react';
import Link from 'next/link';
import { createServiceRoleSupabase } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/supabase/admin-guard';

async function getAnalytics() {
  await requireAdmin();
  const supabase = createServiceRoleSupabase();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [
    driversRes,
    passengersRes,
    ridesRes,
    completedTripsRes,
    todayRidesRes,
    totalRevenueRes,
    avgRatingRes,
  ] = await Promise.all([
    supabase.from('drivers').select('id', { count: 'exact', head: true }),
    supabase.from('users').select('id', { count: 'exact', head: true }).neq('role', 'admin'),
    supabase.from('rides').select('id', { count: 'exact', head: true }).eq('status', 'active'),
    supabase.from('trips').select('id', { count: 'exact', head: true }).eq('status', 'completed'),
    supabase
      .from('rides')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'active')
      .gte('created_at', today.toISOString()),
    supabase
      .from('trips')
      .select('price_per_seat', { head: false })
      .eq('status', 'completed')
      .limit(1000),
    supabase
      .from('trips')
      .select('rating')
      .not('rating', 'is', null)
      .limit(100),
  ]);

  let totalRevenue = 0;
  if (totalRevenueRes.data) {
    totalRevenue = totalRevenueRes.data.reduce((sum: number, trip: any) => sum + (trip.price_per_seat || 0), 0);
  }

  let avgRating = 0;
  if (avgRatingRes.data && avgRatingRes.data.length > 0) {
    avgRating =
      avgRatingRes.data.reduce((sum: number, trip: any) => sum + (trip.rating || 0), 0) / avgRatingRes.data.length;
  }

  return {
    totalDrivers: driversRes.count || 0,
    totalPassengers: passengersRes.count || 0,
    activeRides: ridesRes.count || 0,
    completedTrips: completedTripsRes.count || 0,
    todayRides: todayRidesRes.count || 0,
    totalRevenue,
    avgRating,
  };
}

export default async function AnalyticsPage() {
  const analytics = await getAnalytics();

  const MetricCard = ({ label, value, icon }: { label: string; value: string | number; icon: string }) => (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-500 text-sm font-medium">{label}</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
        </div>
        <div className="text-4xl">{icon}</div>
      </div>
    </div>
  );

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Analytics & Insights</h1>
              <p className="text-gray-600 mt-1">Platform metrics and performance overview</p>
            </div>
            <Link href="/drivers">
              <button className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg">
                ← Back to Dashboard
              </button>
            </Link>
          </div>
        </div>
      </div>

      {/* Metrics */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard label="Total Drivers" value={analytics.totalDrivers} icon="🚗" />
          <MetricCard label="Total Passengers" value={analytics.totalPassengers} icon="👥" />
          <MetricCard label="Active Rides" value={analytics.activeRides} icon="🛣️" />
          <MetricCard label="Completed Trips" value={analytics.completedTrips} icon="✅" />
          <MetricCard label="Rides Today" value={analytics.todayRides} icon="📅" />
          <MetricCard label="Total Revenue" value={`$${analytics.totalRevenue.toFixed(2)}`} icon="💰" />
          <MetricCard label="Avg Rating" value={analytics.avgRating.toFixed(1)} icon="⭐" />
        </div>

        {/* Insights */}
        <div className="mt-8 bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Key Insights</h2>
          <div className="space-y-3 text-gray-600">
            <p>
              ✓ You have <strong>{analytics.totalDrivers}</strong> verified drivers offering rides
            </p>
            <p>
              ✓ <strong>{analytics.totalPassengers}</strong> passengers have joined the platform
            </p>
            <p>
              ✓ <strong>{analytics.completedTrips}</strong> trips have been successfully completed
            </p>
            <p>
              ✓ Average rating: <strong>{analytics.avgRating.toFixed(1)}/5.0</strong> ⭐
            </p>
            <p>
              ✓ Total platform revenue: <strong>${analytics.totalRevenue.toFixed(2)}</strong>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
