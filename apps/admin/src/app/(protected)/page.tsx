import React from 'react';
import Link from 'next/link';
import { createServiceRoleSupabase } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/supabase/admin-guard';

async function getDashboardStats() {
  await requireAdmin();
  const supabase = createServiceRoleSupabase();

  const [driversRes, passengersRes, ridesRes, tripsRes] = await Promise.all([
    supabase.from('drivers').select('id', { count: 'exact', head: true }),
    supabase.from('users').select('id', { count: 'exact', head: true }).neq('role', 'admin'),
    supabase.from('rides').select('id', { count: 'exact', head: true }).eq('status', 'active'),
    supabase.from('trips').select('id', { count: 'exact', head: true }).eq('status', 'completed'),
  ]);

  return {
    totalDrivers: driversRes.count || 0,
    totalPassengers: passengersRes.count || 0,
    activeRides: ridesRes.count || 0,
    completedTrips: tripsRes.count || 0,
  };
}

export default async function DashboardPage() {
  const stats = await getDashboardStats();

  const StatCard = ({ label, value, icon }: { label: string; value: number; icon: string }) => (
    <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-500 text-sm font-medium">{label}</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
        </div>
        <div className="text-4xl">{icon}</div>
      </div>
    </div>
  );

  const NavCard = ({
    title,
    description,
    href,
    icon,
    badge,
  }: {
    title: string;
    description: string;
    href: string;
    icon: string;
    badge?: string;
  }) => (
    <Link href={href}>
      <div className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition cursor-pointer border border-gray-200 hover:border-blue-500">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-3xl">{icon}</span>
              <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
            </div>
            <p className="text-gray-600 text-sm mt-2">{description}</p>
          </div>
          {badge && (
            <span className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm font-medium">
              {badge}
            </span>
          )}
        </div>
      </div>
    </Link>
  );

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600 mt-1">Manage drivers, passengers, and marketplace activity</p>
        </div>
      </div>

      {/* Stats */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard label="Total Drivers" value={stats.totalDrivers} icon="🚗" />
          <StatCard label="Total Passengers" value={stats.totalPassengers} icon="👥" />
          <StatCard label="Active Rides" value={stats.activeRides} icon="🛣️" />
          <StatCard label="Completed Trips" value={stats.completedTrips} icon="✅" />
        </div>

        {/* Navigation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <NavCard
            title="Driver Verification"
            description="Review and approve driver documents (license, insurance, vehicle registration, selfie)"
            href="/drivers"
            icon="📋"
            badge="Pending"
          />
          <NavCard
            title="Verified Drivers"
            description="View all verified drivers and manage their status"
            href="/drivers?verified=true"
            icon="✓"
          />
          <NavCard
            title="Passengers"
            description="View and manage passenger accounts, suspend problem users"
            href="/passengers"
            icon="👤"
          />
          <NavCard
            title="Rides & Offers"
            description="Monitor active rides, offers, and bookings on the platform"
            href="/rides"
            icon="🚗"
          />
          <NavCard
            title="Trips & History"
            description="View completed trips, ratings, and transaction history"
            href="/trips"
            icon="📊"
          />
          <NavCard
            title="Analytics"
            description="View revenue, user metrics, and marketplace insights"
            href="/analytics"
            icon="📈"
          />
          <NavCard
            title="Admin Management"
            description="Create and manage admin accounts with different roles"
            href="/admin"
            icon="👨‍💼"
          />
        </div>
      </div>
    </main>
  );
}
