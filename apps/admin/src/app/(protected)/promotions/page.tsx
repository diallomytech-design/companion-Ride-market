'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { statusVariant, statusLabel } from '@/lib/status';

interface Promotion {
  id: string;
  code: string;
  title: string;
  type: string;
  discount_kind: string;
  discount_value: number;
  usage_count: number;
  usage_limit: number | null;
  audience: string;
  status: string;
}

const TYPE_LABEL: Record<string, string> = {
  coupon: 'Coupon',
  passenger_discount: 'Passenger Discount',
  driver_bonus: 'Driver Bonus',
  referral: 'Referral',
};

const AUDIENCE_LABEL: Record<string, string> = {
  all: 'All',
  new_users: 'New Users',
  drivers: 'Drivers',
  passengers: 'Passengers',
};

export default function PromotionsPage() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [type, setType] = useState('coupon');
  const [discountKind, setDiscountKind] = useState('percent');
  const [discountValue, setDiscountValue] = useState('');
  const [usageLimit, setUsageLimit] = useState('');
  const [audience, setAudience] = useState('all');

  const loadPromotions = () => {
    setLoading(true);
    fetch('/api/promotions')
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) return setError(data.error || 'Failed to fetch promotions');
        setPromotions(Array.isArray(data) ? data : []);
      })
      .catch(() => setError('Failed to fetch promotions'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPromotions();
  }, []);

  const handleToggleStatus = async (promo: Promotion) => {
    const newStatus = promo.status === 'active' ? 'paused' : 'active';
    const res = await fetch(`/api/promotions/${promo.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    });
    if (res.ok) setPromotions((prev) => prev.map((p) => (p.id === promo.id ? { ...p, status: newStatus } : p)));
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this promotion?')) return;
    const res = await fetch(`/api/promotions/${id}`, { method: 'DELETE' });
    if (res.ok) setPromotions((prev) => prev.filter((p) => p.id !== id));
  };

  const handleCreate = async () => {
    if (!code.trim() || !title.trim() || !discountValue) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/promotions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          title,
          type,
          discount_kind: discountKind,
          discount_value: Number(discountValue),
          usage_limit: usageLimit ? Number(usageLimit) : null,
          audience,
        }),
      });
      if (res.ok) {
        setCreateOpen(false);
        setCode('');
        setTitle('');
        setDiscountValue('');
        setUsageLimit('');
        loadPromotions();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main>
      <PageHeader
        title="Promotions"
        subtitle={`${promotions.length} promotions`}
        action={
          <Button className="gap-1.5" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Create Promotion
          </Button>
        }
      />

      {error && <p className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Discount</TableHead>
              <TableHead>Usage</TableHead>
              <TableHead>Audience</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground">Loading...</TableCell></TableRow>
            ) : promotions.length === 0 ? (
              <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground">No promotions found</TableCell></TableRow>
            ) : (
              promotions.map((promo) => (
                <TableRow key={promo.id}>
                  <TableCell><Badge variant="outline" className="font-mono">{promo.code}</Badge></TableCell>
                  <TableCell className="font-medium">{promo.title}</TableCell>
                  <TableCell className="text-muted-foreground">{TYPE_LABEL[promo.type] || promo.type}</TableCell>
                  <TableCell className="font-medium">
                    {promo.discount_kind === 'percent' ? `${promo.discount_value}%` : `$${promo.discount_value}`}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {promo.usage_count} / {promo.usage_limit ?? '∞'}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{AUDIENCE_LABEL[promo.audience] || promo.audience}</TableCell>
                  <TableCell>
                    <button onClick={() => handleToggleStatus(promo)}>
                      <Badge variant={statusVariant(promo.status)} className="cursor-pointer">{statusLabel(promo.status)}</Badge>
                    </button>
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(promo.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Promotion</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Code</Label>
                <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="SUMMER25" />
              </div>
              <div className="space-y-1.5">
                <Label>Title</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Summer Sale" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="coupon">Coupon</SelectItem>
                    <SelectItem value="passenger_discount">Passenger Discount</SelectItem>
                    <SelectItem value="driver_bonus">Driver Bonus</SelectItem>
                    <SelectItem value="referral">Referral</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Audience</Label>
                <Select value={audience} onValueChange={setAudience}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="new_users">New Users</SelectItem>
                    <SelectItem value="drivers">Drivers</SelectItem>
                    <SelectItem value="passengers">Passengers</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Discount Kind</Label>
                <Select value={discountKind} onValueChange={setDiscountKind}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percent">Percent</SelectItem>
                    <SelectItem value="fixed">Fixed ($)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Value</Label>
                <Input type="number" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} placeholder="25" />
              </div>
              <div className="space-y-1.5">
                <Label>Usage Limit</Label>
                <Input type="number" value={usageLimit} onChange={(e) => setUsageLimit(e.target.value)} placeholder="Unlimited" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button disabled={submitting || !code.trim() || !title.trim() || !discountValue} onClick={handleCreate}>
              {submitting ? 'Creating...' : 'Create Promotion'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
