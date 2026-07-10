'use client';

import { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { DataTableToolbar } from '@/components/DataTableToolbar';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { statusVariant, statusLabel } from '@/lib/status';

interface Payout {
  id: string;
  amount: number;
  status: string;
  stripe_transfer_id: string | null;
  created_at: string;
  drivers: { users: { first_name: string; last_name: string } | null } | null;
}

export default function PayoutsPage() {
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');

  useEffect(() => {
    fetch('/api/payouts')
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) return setError(data.error || 'Failed to fetch payouts');
        setPayouts(Array.isArray(data) ? data : []);
      })
      .catch(() => setError('Failed to fetch payouts'))
      .finally(() => setLoading(false));
  }, []);

  const formatTime = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const filtered = useMemo(() => {
    return payouts.filter((p) => {
      const name = p.drivers?.users ? `${p.drivers.users.first_name} ${p.drivers.users.last_name}` : '';
      const matchesSearch = !search || name.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = status === 'all' || p.status === status;
      return matchesSearch && matchesStatus;
    });
  }, [payouts, search, status]);

  return (
    <main>
      <PageHeader title="Driver Payouts" subtitle="Cashout history and transfer status" />

      {error && <p className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

      <DataTableToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search payouts..."
        statusValue={status}
        onStatusChange={setStatus}
        statusOptions={[
          { value: 'all', label: 'All Status' },
          { value: 'pending', label: 'Pending' },
          { value: 'paid', label: 'Paid' },
          { value: 'failed', label: 'Failed' },
        ]}
      />

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Driver</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Transfer ID</TableHead>
              <TableHead>Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Loading...</TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No payouts found</TableCell></TableRow>
            ) : (
              filtered.map((payout) => (
                <TableRow key={payout.id}>
                  <TableCell className="font-medium">
                    {payout.drivers?.users ? `${payout.drivers.users.first_name} ${payout.drivers.users.last_name}` : 'N/A'}
                  </TableCell>
                  <TableCell className="font-medium">${Number(payout.amount).toFixed(2)}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(payout.status)}>{statusLabel(payout.status)}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {payout.stripe_transfer_id ? `${payout.stripe_transfer_id.slice(0, 24)}…` : '—'}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatTime(payout.created_at)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </main>
  );
}
