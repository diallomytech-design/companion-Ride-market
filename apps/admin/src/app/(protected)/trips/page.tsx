'use client';

import { Suspense, useCallback, useMemo, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { DataTableToolbar } from '@/components/DataTableToolbar';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { statusVariant, statusLabel } from '@/lib/status';
import { useAutoRefresh } from '@/hooks/useAutoRefresh';

interface Trip {
  id: string;
  reference_code: string;
  from_location: string;
  to_location: string;
  departure_time: string;
  arrival_time?: string;
  status: string;
  final_price: number;
}

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Status' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function TripsPage() {
  return (
    <Suspense fallback={<main className="text-center text-muted-foreground">Loading...</main>}>
      <TripsPageContent />
    </Suspense>
  );
}

function TripsPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialStatus = searchParams.get('status');

  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(
    STATUS_OPTIONS.some((opt) => opt.value === initialStatus) ? initialStatus! : 'all'
  );

  const [refreshing, setRefreshing] = useState(false);

  const loadTrips = useCallback((isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    fetch('/api/trips', { cache: 'no-store' })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) return setError(data.error || 'Failed to fetch trips');
        setError(null);
        setTrips(Array.isArray(data) ? data : []);
      })
      .catch(() => setError('Failed to fetch trips'))
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  useAutoRefresh(loadTrips);

  const formatTime = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const filtered = useMemo(() => {
    return trips.filter((t) => {
      const matchesSearch =
        !search ||
        t.from_location.toLowerCase().includes(search.toLowerCase()) ||
        t.to_location.toLowerCase().includes(search.toLowerCase()) ||
        t.reference_code?.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = status === 'all' || t.status === status;
      return matchesSearch && matchesStatus;
    });
  }, [trips, search, status]);

  return (
    <main>
      <PageHeader
        title="Trips & History"
        subtitle={`${trips.length} total trips`}
        action={
          <Button variant="outline" className="gap-1.5" disabled={refreshing} onClick={() => loadTrips(true)}>
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
        }
      />

      {error && <p className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

      <DataTableToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by route or trip #..."
        statusValue={status}
        onStatusChange={setStatus}
        statusOptions={STATUS_OPTIONS}
      />

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Trip #</TableHead>
              <TableHead>Route</TableHead>
              <TableHead>Departure</TableHead>
              <TableHead>Fare</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Loading...</TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No trips found</TableCell></TableRow>
            ) : (
              filtered.map((trip) => (
                <TableRow
                  key={trip.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => router.push(`/trips/${trip.id}`)}
                >
                  <TableCell className="font-mono text-xs text-muted-foreground">{trip.reference_code}</TableCell>
                  <TableCell className="font-medium">{trip.from_location} → {trip.to_location}</TableCell>
                  <TableCell className="text-muted-foreground">{formatTime(trip.departure_time)}</TableCell>
                  <TableCell className="font-medium">${Number(trip.final_price).toFixed(2)}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(trip.status)}>{statusLabel(trip.status)}</Badge>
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
