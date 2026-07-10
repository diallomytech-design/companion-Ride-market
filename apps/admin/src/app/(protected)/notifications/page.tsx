'use client';

import { useState } from 'react';
import { Bell, Send } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface BroadcastResult {
  totalTargeted: number;
  withToken: number;
  withoutToken: number;
  sent: number;
  failed: number;
}

export default function NotificationsPage() {
  const [audience, setAudience] = useState('all');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<BroadcastResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSend = async () => {
    if (!title.trim() || !message.trim()) return;
    setSending(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/notifications/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audience, title, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to send notification');
        return;
      }
      setResult(data);
      setTitle('');
      setMessage('');
    } catch {
      setError('Failed to send notification');
    } finally {
      setSending(false);
    }
  };

  return (
    <main>
      <PageHeader title="Push Notifications" subtitle="Send notifications to users" />

      <Card className="max-w-2xl">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
              <Bell className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle>Compose Notification</CardTitle>
              <CardDescription>Send push notifications to targeted audiences</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label>Target Audience</Label>
            <Select value={audience} onValueChange={setAudience}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                <SelectItem value="drivers">Drivers</SelectItem>
                <SelectItem value="passengers">Passengers</SelectItem>
                <SelectItem value="new_users">New Users (last 30 days)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Notification title" />
          </div>

          <div className="space-y-1.5">
            <Label>Message</Label>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your notification message..."
              rows={4}
            />
          </div>

          {error && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

          {result && (
            <div className="rounded-lg bg-success/10 p-4 text-sm text-foreground">
              <div className="font-semibold text-success">Notification sent</div>
              <div className="mt-1 text-muted-foreground">
                Targeted {result.totalTargeted} user(s) · {result.withToken} had a push token · {result.sent} sent
                {result.withoutToken > 0 ? ` · ${result.withoutToken} had no token yet` : ''}
                {result.failed > 0 ? ` · ${result.failed} failed` : ''}
              </div>
            </div>
          )}

          <Button className="w-full gap-2" disabled={sending || !title.trim() || !message.trim()} onClick={handleSend}>
            <Send className="h-4 w-4" />
            {sending ? 'Sending...' : 'Send Notification'}
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
