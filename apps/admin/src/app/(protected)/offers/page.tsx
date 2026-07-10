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

interface Offer {
  id: string;
  offered_price: number;
  seats_requested: number;
  status: string;
  created_at: string;
  responded_at?: string;
  rides: { from_location: string; to_location: string } | null;
  users: { first_name: string; last_name: string } | null;
  drivers: { users: { first_name: string; last_name: string } | null } | null;
}

export default function OffersPage() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  const loadOffers = useCallback((isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    fetch('/api/offers', { cache: 'no-store' })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) return setError(data.error || 'Failed to fetch offers');
        setError(null);
        setOffers(Array.isArray(data) ? data : []);
      })
      .catch(() => setError('Failed to fetch offers'))
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  useAutoRefresh(loadOffers);

  const formatTime = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const filtered = useMemo(() => {
    return offers.filter((o) => {
      const passenger = o.users ? `${o.users.first_name} ${o.users.last_name}` : '';
      const driver = o.drivers?.users ? `${o.drivers.users.first_name} ${o.drivers.users.last_name}` : '';
      const matchesSearch = !search || passenger.toLowerCase().includes(search.toLowerCase()) || driver.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = status === 'all' || o.status === status;
      return matchesSearch && matchesStatus;
    });
  }, [offers, search, status]);

  return (
    <main>
      <PageHeader
        title="Ride Offers"
        subtitle={`${offers.length} total offers`}
        action={
          <Button variant="outline" className="gap-1.5" disabled={refreshing} onClick={() => loadOffers(true)}>
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
        }
      />

      {error && <p className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

      <DataTableToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search offers..."
        statusValue={status}
        onStatusChange={setStatus}
        statusOptions={[
          { value: 'all', label: 'All Status' },
          { value: 'pending', label: 'Pending' },
          { value: 'accepted', label: 'Accepted' },
          { value: 'declined', label: 'Declined' },
          { value: 'expired', label: 'Expired' },
          { value: 'cancelled', label: 'Cancelled' },
        ]}
      />

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Route</TableHead>
              <TableHead>Passenger</TableHead>
              <TableHead>Driver</TableHead>
              <TableHead>Offered Price</TableHead>
              <TableHead>Seats</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">Loading...</TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">No ride offers found</TableCell></TableRow>
            ) : (
              filtered.map((offer) => (
                <TableRow key={offer.id}>
                  <TableCell className="font-medium">
                    {offer.rides ? `${offer.rides.from_location} → ${offer.rides.to_location}` : 'N/A'}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {offer.users?.first_name || offer.users?.last_name
                      ? `${offer.users.first_name || ''} ${offer.users.last_name || ''}`.trim()
                      : 'N/A'}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {offer.drivers?.users ? `${offer.drivers.users.first_name} ${offer.drivers.users.last_name}` : 'N/A'}
                  </TableCell>
                  <TableCell className="font-medium">${Number(offer.offered_price).toFixed(2)}</TableCell>
                  <TableCell className="text-muted-foreground">{offer.seats_requested}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(offer.status)}>{statusLabel(offer.status)}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatTime(offer.created_at)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </main>
  );
}
