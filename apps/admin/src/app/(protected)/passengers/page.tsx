'use client';

import { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { DataTableToolbar } from '@/components/DataTableToolbar';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

interface Passenger {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  avatar_url?: string;
  created_at: string;
  deleted_at: string | null;
}

export default function PassengersPage() {
  const [passengers, setPassengers] = useState<Passenger[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch('/api/passengers')
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) return setError(data.error || 'Failed to fetch passengers');
        setPassengers(Array.isArray(data) ? data : []);
      })
      .catch(() => setError('Failed to fetch passengers'))
      .finally(() => setLoading(false));
  }, []);

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

  const filtered = useMemo(() => {
    if (!search) return passengers;
    const q = search.toLowerCase();
    return passengers.filter(
      (p) => `${p.first_name || ''} ${p.last_name || ''}`.toLowerCase().includes(q) || p.email.toLowerCase().includes(q)
    );
  }, [passengers, search]);

  return (
    <main>
      <PageHeader title="Passengers" subtitle={`${passengers.length} registered passengers`} />

      {error && <p className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

      <DataTableToolbar searchValue={search} onSearchChange={setSearch} searchPlaceholder="Search passengers..." />

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Passenger</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Joined</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground">Loading...</TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground">No passengers found</TableCell></TableRow>
            ) : (
              filtered.map((passenger) => (
                <TableRow key={passenger.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="gradient-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white">
                        {(passenger.first_name || passenger.email).charAt(0).toUpperCase()}
                      </div>
                      <span className="font-medium text-foreground">
                        {passenger.first_name || passenger.last_name ? `${passenger.first_name || ''} ${passenger.last_name || ''}`.trim() : 'Unnamed user'}
                      </span>
                      {passenger.deleted_at && <Badge variant="destructive">Deleted</Badge>}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{passenger.email}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(passenger.created_at)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </main>
  );
}
