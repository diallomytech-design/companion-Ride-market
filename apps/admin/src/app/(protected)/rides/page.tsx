'use client';

import { useCallback, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { DataTableToolbar } from '@/components/DataTableToolbar';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { statusVariant, statusLabel } from '@/lib/status';
import { useAutoRefresh } from '@/hooks/useAutoRefresh';

interface Ride {
  id: string;
  from_location: string;
  to_location: string;
  departure_time: string;
  seats_available: number;
  price_per_seat: number;
  status: string;
  drivers: { users: { first_name: string; last_name: string } | null } | null;
}

export default function RidesPage() {
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  const loadRides = useCallback((isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    fetch('/api/rides', { cache: 'no-store' })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) return setError(data.error || 'Failed to fetch rides');
        setError(null);
        setRides(Array.isArray(data) ? data : []);
      })
      .catch(() => setError('Failed to fetch rides'))
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  useAutoRefresh(loadRides);

  const formatTime = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  const filtered = useMemo(() => {
    return rides.filter((r) => {
      const driverName = r.drivers?.users ? `${r.drivers.users.first_name} ${r.drivers.users.last_name}` : '';
      const matchesSearch =
        !search ||
        r.from_location.toLowerCase().includes(search.toLowerCase()) ||
        r.to_location.toLowerCase().includes(search.toLowerCase()) ||
        driverName.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = status === 'all' || r.status === status;
      return matchesSearch && matchesStatus;
    });
  }, [rides, search, status]);

  return (
    <main>
      <PageHeader
        title="Rides"
        subtitle={`${rides.length} posted rides`}
        action={
          <Button variant="outline" className="gap-1.5" disabled={refreshing} onClick={() => loadRides(true)}>
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
        }
      />

      {error && <p className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

      <DataTableToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search rides..."
        statusValue={status}
        onStatusChange={setStatus}
        statusOptions={[
          { value: 'all', label: 'All Status' },
          { value: 'active', label: 'Active' },
          { value: 'completed', label: 'Completed' },
          { value: 'cancelled', label: 'Cancelled' },
        ]}
      />

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Route</TableHead>
              <TableHead>Driver</TableHead>
              <TableHead>Departure</TableHead>
              <TableHead>Seats</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">Loading...</TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">No rides found</TableCell></TableRow>
            ) : (
              filtered.map((ride) => (
                <TableRow key={ride.id}>
                  <TableCell className="font-medium">{ride.from_location} → {ride.to_location}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {ride.drivers?.users ? `${ride.drivers.users.first_name} ${ride.drivers.users.last_name}` : 'N/A'}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatTime(ride.departure_time)}</TableCell>
                  <TableCell>{ride.seats_available}</TableCell>
                  <TableCell className="font-medium">${ride.price_per_seat}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(ride.status)}>{statusLabel(ride.status)}</Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </main>
  );
}
