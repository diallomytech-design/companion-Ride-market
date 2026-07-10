'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Star } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { DataTableToolbar } from '@/components/DataTableToolbar';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface Driver {
  id: string;
  user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  vehicle_type: string;
  license_plate: string;
  rating: number;
  total_trips: number;
  verified: boolean;
}

export default function DriversPage() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');

  useEffect(() => {
    fetch('/api/drivers/pending', { credentials: 'include' })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) return setError(data.error || 'Failed to fetch drivers');
        setDrivers(Array.isArray(data) ? data : []);
      })
      .catch(() => setError('Failed to fetch drivers'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return drivers.filter((d) => {
      const name = `${d.first_name} ${d.last_name}`.toLowerCase();
      const matchesSearch = !search || name.includes(search.toLowerCase()) || d.email.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = status === 'all' || (status === 'verified' ? d.verified : !d.verified);
      return matchesSearch && matchesStatus;
    });
  }, [drivers, search, status]);

  return (
    <main>
      <PageHeader title="Driver Management" subtitle={`${drivers.length} registered drivers`} />

      {error && <p className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

      <DataTableToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search drivers..."
        statusValue={status}
        onStatusChange={setStatus}
        statusOptions={[
          { value: 'all', label: 'All Status' },
          { value: 'verified', label: 'Verified' },
          { value: 'pending', label: 'Pending' },
        ]}
      />

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Driver</TableHead>
              <TableHead>Vehicle</TableHead>
              <TableHead>Plate</TableHead>
              <TableHead>Rating</TableHead>
              <TableHead>Trips</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">Loading...</TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">No drivers found</TableCell></TableRow>
            ) : (
              filtered.map((driver) => (
                <TableRow key={driver.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="gradient-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white">
                        {(driver.first_name || driver.email).charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium text-foreground">{driver.first_name} {driver.last_name}</div>
                        <div className="text-xs text-muted-foreground">{driver.email}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{driver.vehicle_type}</TableCell>
                  <TableCell className="text-muted-foreground">{driver.license_plate}</TableCell>
                  <TableCell>
                    <span className="flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {Number(driver.rating).toFixed(1)}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{driver.total_trips}</TableCell>
                  <TableCell>
                    <Badge variant={driver.verified ? 'success' : 'warning'}>{driver.verified ? 'Verified' : 'Pending'}</Badge>
                  </TableCell>
                  <TableCell>
                    <Link href={`/drivers/${driver.id}`}>
                      <Button size="sm" variant="outline">Review</Button>
                    </Link>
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
