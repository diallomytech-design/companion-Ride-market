'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface Admin {
  user_id: string;
  role: string;
  created_at: string;
  users?: { email: string; first_name: string; last_name: string };
}

export default function AdminManagementPage() {
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAdmins = () => {
    setLoading(true);
    fetch('/api/admin/list')
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) return setError(data.error || 'Failed to fetch admins');
        setAdmins(Array.isArray(data) ? data : []);
      })
      .catch(() => setError('Failed to fetch admins'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAdmins();
  }, []);

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

  const handleRemove = async (userId: string) => {
    if (!confirm('Remove admin access for this user?')) return;
    setBusyId(userId);
    try {
      const res = await fetch(`/api/admin/list?userId=${userId}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        setAdmins((prev) => prev.filter((a) => a.user_id !== userId));
      } else {
        alert(data.error || 'Failed to remove admin');
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main>
      <PageHeader
        title="Admins"
        subtitle={`${admins.length} admin accounts`}
        action={
          <Link href="/admin/create-admin">
            <Button className="gap-1.5">
              <Plus className="h-4 w-4" />
              Invite Admin
            </Button>
          </Link>
        }
      />

      {error && <p className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Admin</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Invited</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">Loading...</TableCell></TableRow>
            ) : admins.length === 0 ? (
              <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">No admins found</TableCell></TableRow>
            ) : (
              admins.map((admin) => (
                <TableRow key={admin.user_id}>
                  <TableCell>
                    <div className="font-medium text-foreground">
                      {admin.users?.first_name || admin.users?.last_name
                        ? `${admin.users.first_name || ''} ${admin.users.last_name || ''}`.trim()
                        : 'Unnamed admin'}
                    </div>
                    <div className="text-xs text-muted-foreground">{admin.users?.email || 'N/A'}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={admin.role === 'superadmin' ? 'default' : 'secondary'} className="capitalize">
                      {admin.role}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(admin.created_at)}</TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" disabled={busyId === admin.user_id} onClick={() => handleRemove(admin.user_id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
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
