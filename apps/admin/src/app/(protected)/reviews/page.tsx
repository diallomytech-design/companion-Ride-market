'use client';

import { useEffect, useMemo, useState } from 'react';
import { Star, Flag, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { DataTableToolbar } from '@/components/DataTableToolbar';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface Review {
  id: string;
  direction: 'passenger_to_driver' | 'driver_to_passenger';
  fromName: string;
  fromRole: string;
  toName: string;
  toRole: string;
  rating: number;
  text: string | null;
  status: string;
  created_at: string;
}

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadReviews = () => {
    setLoading(true);
    fetch('/api/reviews')
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) return setError(data.error || 'Failed to fetch reviews');
        setReviews(Array.isArray(data) ? data : []);
      })
      .catch(() => setError('Failed to fetch reviews'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const handleFlag = async (id: string) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(id)}/flag`, { method: 'POST' });
      const updated = await res.json();
      if (res.ok) {
        setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, status: updated.status } : r)));
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this review permanently?')) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (res.ok) setReviews((prev) => prev.filter((r) => r.id !== id));
    } finally {
      setBusyId(null);
    }
  };

  const filtered = useMemo(() => {
    if (filter === 'all') return reviews;
    return reviews.filter((r) => r.status === filter);
  }, [reviews, filter]);

  return (
    <main>
      <PageHeader title="Reviews" subtitle="Review moderation panel" />

      {error && <p className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

      <DataTableToolbar
        statusValue={filter}
        onStatusChange={setFilter}
        statusOptions={[
          { value: 'all', label: 'All Reviews' },
          { value: 'active', label: 'Active' },
          { value: 'flagged', label: 'Flagged' },
        ]}
      />

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>From</TableHead>
              <TableHead>To</TableHead>
              <TableHead>Rating</TableHead>
              <TableHead>Comment</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">Loading...</TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">No reviews found</TableCell></TableRow>
            ) : (
              filtered.map((review) => (
                <TableRow key={review.id}>
                  <TableCell>
                    <div className="font-medium text-foreground">{review.fromName}</div>
                    <div className="text-xs text-muted-foreground">{review.fromRole}</div>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-foreground">{review.toName}</div>
                    <div className="text-xs text-muted-foreground">{review.toRole}</div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`h-3.5 w-3.5 ${i < review.rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30'}`} />
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-xs truncate text-muted-foreground">{review.text || '—'}</TableCell>
                  <TableCell>
                    <Badge variant={review.status === 'flagged' ? 'warning' : 'success'}>
                      {review.status === 'flagged' ? 'Flagged' : 'Active'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" disabled={busyId === review.id} onClick={() => handleFlag(review.id)}>
                        <Flag className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" disabled={busyId === review.id} onClick={() => handleDelete(review.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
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
