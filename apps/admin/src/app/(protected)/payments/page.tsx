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

interface Payment {
  id: string;
  amount: number;
  status: string;
  stripe_payment_intent_id: string;
  created_at: string;
  users: { first_name: string; last_name: string } | null;
  ride_offers: { offered_price: number } | null;
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  const loadPayments = useCallback((isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    fetch('/api/payments', { cache: 'no-store' })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) return setError(data.error || 'Failed to fetch payments');
        setError(null);
        setPayments(Array.isArray(data) ? data : []);
      })
      .catch(() => setError('Failed to fetch payments'))
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  useAutoRefresh(loadPayments);

  const formatTime = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const filtered = useMemo(() => {
    return payments.filter((p) => {
      const name = p.users ? `${p.users.first_name} ${p.users.last_name}` : '';
      const matchesSearch = !search || name.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = status === 'all' || p.status === status;
      return matchesSearch && matchesStatus;
    });
  }, [payments, search, status]);

  return (
    <main>
      <PageHeader
        title="Payments"
        subtitle="Stripe payment intents for accepted ride offers"
        action={
          <Button variant="outline" className="gap-1.5" disabled={refreshing} onClick={() => loadPayments(true)}>
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
        }
      />

      {error && <p className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

      <DataTableToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search payments..."
        statusValue={status}
        onStatusChange={setStatus}
        statusOptions={[
          { value: 'all', label: 'All Status' },
          { value: 'requires_capture', label: 'Requires Capture' },
          { value: 'captured', label: 'Captured' },
          { value: 'canceled', label: 'Canceled' },
          { value: 'failed', label: 'Failed' },
        ]}
      />

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Passenger</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Payment Intent</TableHead>
              <TableHead>Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Loading...</TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No payments found</TableCell></TableRow>
            ) : (
              filtered.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell className="font-medium">
                    {payment.users?.first_name || payment.users?.last_name
                      ? `${payment.users.first_name || ''} ${payment.users.last_name || ''}`.trim()
                      : 'N/A'}
                  </TableCell>
                  <TableCell className="font-medium">${Number(payment.amount).toFixed(2)}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(payment.status)}>{statusLabel(payment.status)}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {payment.stripe_payment_intent_id.slice(0, 24)}…
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatTime(payment.created_at)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </main>
  );
}
