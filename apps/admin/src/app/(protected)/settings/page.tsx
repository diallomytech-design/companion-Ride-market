'use client';

import { useEffect, useState } from 'react';
import { Save, AlertTriangle } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

interface Settings {
  platform_fee_pct: number;
  min_ride_price: number;
  max_ride_price: number;
  free_cancellation_window_hours: number;
  cancellation_fee: number;
  support_email: string | null;
  terms_url: string | null;
  privacy_url: string | null;
  maintenance_mode: boolean;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch('/api/settings')
      .then((res) => res.json())
      .then(setSettings)
      .catch((err) => console.error('Error fetching settings:', err))
      .finally(() => setLoading(false));
  }, []);

  const update = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    setSettings((prev) => (prev ? { ...prev, [key]: value } : prev));
    setSaved(false);
  };

  const handleSave = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (res.ok) setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  if (loading || !settings) {
    return (
      <main>
        <PageHeader title="Platform Settings" subtitle="Configure your rideshare platform" />
        <div className="py-16 text-center text-muted-foreground">Loading...</div>
      </main>
    );
  }

  return (
    <main>
      <PageHeader
        title="Platform Settings"
        subtitle="Configure your rideshare platform"
        action={
          <Button className="gap-1.5" disabled={saving} onClick={handleSave}>
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : saved ? 'Saved' : 'Save Changes'}
          </Button>
        }
      />

      <div className="space-y-4 max-w-3xl">
        <Card>
          <CardHeader><CardTitle>Pricing</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Platform Fee (%)</Label>
              <Input type="number" value={settings.platform_fee_pct} onChange={(e) => update('platform_fee_pct', Number(e.target.value))} />
            </div>
            <div className="space-y-1.5">
              <Label>Minimum Ride Price ($)</Label>
              <Input type="number" value={settings.min_ride_price} onChange={(e) => update('min_ride_price', Number(e.target.value))} />
            </div>
            <div className="space-y-1.5">
              <Label>Maximum Ride Price ($)</Label>
              <Input type="number" value={settings.max_ride_price} onChange={(e) => update('max_ride_price', Number(e.target.value))} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Cancellation Rules</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Free Cancellation Window (hours before departure)</Label>
              <Input
                type="number"
                value={settings.free_cancellation_window_hours}
                onChange={(e) => update('free_cancellation_window_hours', Number(e.target.value))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Cancellation Fee ($)</Label>
              <Input type="number" value={settings.cancellation_fee} onChange={(e) => update('cancellation_fee', Number(e.target.value))} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>General</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Support Email</Label>
              <Input
                value={settings.support_email || ''}
                onChange={(e) => update('support_email', e.target.value)}
                placeholder="support@companion.app"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Terms & Conditions URL</Label>
              <Input value={settings.terms_url || ''} onChange={(e) => update('terms_url', e.target.value)} placeholder="https://..." />
            </div>
            <div className="space-y-1.5">
              <Label>Privacy Policy URL</Label>
              <Input value={settings.privacy_url || ''} onChange={(e) => update('privacy_url', e.target.value)} placeholder="https://..." />
            </div>
          </CardContent>
        </Card>

        <Card className="border-destructive/30">
          <CardContent className="flex items-center justify-between p-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 text-destructive" />
              <div>
                <div className="font-medium text-foreground">Maintenance Mode</div>
                <div className="text-sm text-muted-foreground">
                  Persists a config flag only — no booking flow currently checks this yet.
                </div>
              </div>
            </div>
            <Switch checked={settings.maintenance_mode} onCheckedChange={(checked) => update('maintenance_mode', checked)} />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
