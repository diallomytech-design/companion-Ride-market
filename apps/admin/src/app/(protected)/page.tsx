'use client';

import { useCallback, useState } from 'react';
import dynamic from 'next/dynamic';
import { useAutoRefresh } from '@/hooks/useAutoRefresh';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import {
  Users,
  Car,
  UserRound,
  Route,
  CheckCircle2,
  DollarSign,
  AlertCircle,
  Headphones,
  XCircle,
  CalendarCheck,
  RefreshCw,
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { StatCard } from '@/components/StatCard';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

// Leaflet touches window/document at import time, so this must never be
// server-rendered.
const RideRequestHeatmap = dynamic(() => import('@/components/RideRequestHeatmap'), { ssr: false });

interface Trend {
  sparkline: number[];
  delta: number;
}

interface Stats {
  totalUsers: number;
  totalUsersTrend: Trend;
  totalDrivers: number;
  totalDriversTrend: Trend;
  totalPassengers: number;
  totalPassengersTrend: Trend;
  activeTrips: number;
  completedTrips: number;
  completedTripsTrend: Trend;
  totalRevenue: number;
  totalRevenueTrend: Trend;
  pendingVerifications: number;
  openTickets: number;
  openTicketsTrend: Trend;
  cancelledToday: number;
  todaysBookings: number;
  revenueByDay: { day: string; value: number }[];
  tripsByDay: { day: string; value: number }[];
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = useCallback((isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    fetch('/api/dashboard/stats', { cache: 'no-store' })
      .then((res) => res.json())
      .then(setStats)
      .catch((err) => console.error('Error fetching stats:', err))
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  // Dashboard stats (daily counts, revenue totals) don't change meaningfully
  // in 15s — a 60s interval still feels live without re-running the
  // multi-table aggregate 4x as often as needed.
  useAutoRefresh(loadStats, 60_000);

  return (
    <main>
      <PageHeader
        title="Dashboard"
        subtitle="Welcome back. Here's what's happening today."
        action={
          <Button variant="outline" className="gap-1.5" disabled={refreshing} onClick={() => loadStats(true)}>
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          icon={Users}
          label="Total Users"
          value={loading ? '-' : stats?.totalUsers ?? 0}
          delta={stats?.totalUsersTrend.delta}
          sparkline={stats?.totalUsersTrend.sparkline}
          color="indigo"
        />
        <StatCard
          icon={Car}
          label="Total Drivers"
          value={loading ? '-' : stats?.totalDrivers ?? 0}
          delta={stats?.totalDriversTrend.delta}
          sparkline={stats?.totalDriversTrend.sparkline}
          color="teal"
          href="/drivers"
        />
        <StatCard
          icon={UserRound}
          label="Total Passengers"
          value={loading ? '-' : stats?.totalPassengers ?? 0}
          delta={stats?.totalPassengersTrend.delta}
          sparkline={stats?.totalPassengersTrend.sparkline}
          color="purple"
          href="/passengers"
        />
        <StatCard
          icon={Route}
          label="Active Trips"
          value={loading ? '-' : stats?.activeTrips ?? 0}
          color="amber"
          href="/trips?status=in_progress"
        />
        <StatCard
          icon={CheckCircle2}
          label="Completed Trips"
          value={loading ? '-' : stats?.completedTrips ?? 0}
          delta={stats?.completedTripsTrend.delta}
          sparkline={stats?.completedTripsTrend.sparkline}
          color="green"
          href="/trips?status=completed"
        />
        <StatCard
          icon={DollarSign}
          label="Total Revenue"
          value={loading ? '-' : `$${(stats?.totalRevenue ?? 0).toFixed(2)}`}
          delta={stats?.totalRevenueTrend.delta}
          sparkline={stats?.totalRevenueTrend.sparkline}
          color="blue"
          href="/payments"
        />
        <StatCard
          icon={AlertCircle}
          label="Pending Verifications"
          value={loading ? '-' : stats?.pendingVerifications ?? 0}
          color="amber"
          href="/drivers"
        />
        <StatCard
          icon={Headphones}
          label="Open Tickets"
          value={loading ? '-' : stats?.openTickets ?? 0}
          delta={stats?.openTicketsTrend.delta}
          sparkline={stats?.openTicketsTrend.sparkline}
          color="rose"
          href="/support"
        />
        <StatCard
          icon={XCircle}
          label="Cancelled Today"
          value={loading ? '-' : stats?.cancelledToday ?? 0}
          color="red"
          href="/trips?status=cancelled"
        />
        <StatCard
          icon={CalendarCheck}
          label="Today's Bookings"
          value={loading ? '-' : stats?.todaysBookings ?? 0}
          color="purple"
          href="/offers"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Revenue Overview</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.revenueByDay || []}>
                <defs>
                  <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                <Area type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={2} fill="url(#revenueFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Trips This Week</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.tripsByDay || []}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="value" fill="#14b8a6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6">
        <RideRequestHeatmap />
      </div>
    </main>
  );
}
