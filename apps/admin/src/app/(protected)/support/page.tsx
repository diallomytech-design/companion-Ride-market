'use client';

import { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { DataTableToolbar } from '@/components/DataTableToolbar';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { statusVariant, statusLabel } from '@/lib/status';

interface Ticket {
  id: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  created_at: string;
  users: { first_name: string; last_name: string; email: string } | null;
}

const PRIORITY_COLOR: Record<string, string> = {
  low: 'text-muted-foreground',
  medium: 'text-amber-500',
  high: 'text-orange-500',
  urgent: 'text-destructive',
};

export default function SupportPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [selected, setSelected] = useState<Ticket | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('other');
  const [priority, setPriority] = useState('medium');
  const [submitting, setSubmitting] = useState(false);

  const loadTickets = () => {
    setLoading(true);
    fetch('/api/support')
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) return setError(data.error || 'Failed to fetch tickets');
        setTickets(Array.isArray(data) ? data : []);
      })
      .catch(() => setError('Failed to fetch tickets'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const filtered = useMemo(() => {
    return tickets.filter((t) => {
      const matchesSearch = !search || t.subject.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = status === 'all' || t.status === status;
      return matchesSearch && matchesStatus;
    });
  }, [tickets, search, status]);

  const openTicketsCount = tickets.filter((t) => t.status === 'open').length;

  const handleStatusChange = async (id: string, newStatus: string) => {
    const res = await fetch(`/api/support/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    });
    if (res.ok) {
      setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, status: newStatus } : t)));
      setSelected((prev) => (prev ? { ...prev, status: newStatus } : prev));
    }
  };

  const handleCreate = async () => {
    if (!subject.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, category, priority }),
      });
      if (res.ok) {
        setCreateOpen(false);
        setSubject('');
        setCategory('other');
        setPriority('medium');
        loadTickets();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main>
      <PageHeader
        title="Support Center"
        subtitle={`${openTicketsCount} open tickets`}
        action={
          <Button className="gap-1.5" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Create Ticket
          </Button>
        }
      />

      {error && <p className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

      <DataTableToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search tickets..."
        statusValue={status}
        onStatusChange={setStatus}
        statusOptions={[
          { value: 'all', label: 'All' },
          { value: 'open', label: 'Open' },
          { value: 'in_progress', label: 'In Progress' },
          { value: 'resolved', label: 'Resolved' },
          { value: 'closed', label: 'Closed' },
        ]}
      />

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Subject</TableHead>
              <TableHead>Reporter</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">Loading...</TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">No tickets found</TableCell></TableRow>
            ) : (
              filtered.map((ticket) => (
                <TableRow key={ticket.id}>
                  <TableCell className="font-medium">{ticket.subject}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {ticket.users?.first_name || ticket.users?.last_name
                      ? `${ticket.users.first_name || ''} ${ticket.users.last_name || ''}`.trim()
                      : ticket.users?.email || 'N/A'}
                  </TableCell>
                  <TableCell className="text-muted-foreground capitalize">{ticket.category}</TableCell>
                  <TableCell>
                    <span className={`font-medium capitalize ${PRIORITY_COLOR[ticket.priority]}`}>● {ticket.priority}</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(ticket.status)}>{statusLabel(ticket.status)}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(ticket.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </TableCell>
                  <TableCell>
                    <Button size="sm" variant="outline" onClick={() => setSelected(ticket)}>Open</Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent>
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>{selected.subject}</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 text-sm">
                <div><span className="text-muted-foreground">Reporter: </span>{selected.users ? `${selected.users.first_name} ${selected.users.last_name} (${selected.users.email})` : 'N/A'}</div>
                <div><span className="text-muted-foreground">Category: </span><span className="capitalize">{selected.category}</span></div>
                <div><span className="text-muted-foreground">Priority: </span><span className="capitalize">{selected.priority}</span></div>
                <div><span className="text-muted-foreground">Status: </span><Badge variant={statusVariant(selected.status)}>{statusLabel(selected.status)}</Badge></div>
              </div>
              <DialogFooter>
                {selected.status !== 'in_progress' && (
                  <Button variant="outline" onClick={() => handleStatusChange(selected.id, 'in_progress')}>Mark In Progress</Button>
                )}
                {selected.status !== 'resolved' && (
                  <Button variant="success" onClick={() => handleStatusChange(selected.id, 'resolved')}>Mark Resolved</Button>
                )}
                {selected.status !== 'closed' && (
                  <Button variant="secondary" onClick={() => handleStatusChange(selected.id, 'closed')}>Close Ticket</Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Ticket</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Describe the issue" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="payment">Payment</SelectItem>
                    <SelectItem value="safety">Safety</SelectItem>
                    <SelectItem value="technical">Technical</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select value={priority} onValueChange={setPriority}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button disabled={submitting || !subject.trim()} onClick={handleCreate}>
              {submitting ? 'Creating...' : 'Create Ticket'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
