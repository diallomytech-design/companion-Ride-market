'use client';

import { Suspense, useCallback, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, RefreshCw, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useAutoRefresh } from '@/hooks/useAutoRefresh';

interface Conversation {
  id: string;
  from_location: string;
  to_location: string;
  users: { first_name: string; last_name: string } | null;
  drivers: { users: { first_name: string; last_name: string } | null } | null;
  messageCount: number;
  lastMessageBody: string;
  lastMessageAt: string;
}

interface Message {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
  deleted_at: string | null;
}

interface Thread {
  trip: {
    id: string;
    from_location: string;
    to_location: string;
    users: { first_name: string; last_name: string } | null;
    drivers: { users: { first_name: string; last_name: string } | null } | null;
  };
  messages: Message[];
}

function formatTime(dateString?: string) {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<main className="text-center text-muted-foreground">Loading...</main>}>
      <MessagesPageContent />
    </Suspense>
  );
}

function MessagesPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tripId = searchParams.get('tripId');

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [thread, setThread] = useState<Thread | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadMessages = useCallback((isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    setError(null);
    const url = tripId ? `/api/messages?tripId=${tripId}` : '/api/messages';

    fetch(url, { cache: 'no-store' })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) return setError(data.error || 'Failed to fetch messages');
        if (tripId) setThread(data);
        else setConversations(Array.isArray(data) ? data : []);
      })
      .catch(() => setError('Failed to fetch messages'))
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, [tripId]);

  useAutoRefresh(loadMessages);

  const handleDeleteMessage = (messageId: string) => {
    setDeletingId(messageId);
    fetch(`/api/messages/${messageId}`, { method: 'DELETE' })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) return setError(data.error || 'Failed to delete message');
        loadMessages();
      })
      .catch(() => setError('Failed to delete message'))
      .finally(() => setDeletingId(null));
  };

  if (tripId) {
    return (
      <main>
        <Button variant="ghost" size="sm" className="mb-3 -ml-2 gap-1.5" onClick={() => router.push('/messages')}>
          <ArrowLeft className="h-4 w-4" />
          Back to all conversations
        </Button>
        <PageHeader
          title={thread?.trip ? `${thread.trip.from_location} → ${thread.trip.to_location}` : 'Conversation'}
          subtitle="Visible to admins for support/moderation purposes only"
          action={
            <Button variant="outline" className="gap-1.5" disabled={refreshing} onClick={() => loadMessages(true)}>
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
          }
        />

        {error && <p className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

        <Card>
          <CardContent className="p-5">
            {loading ? (
              <div className="py-8 text-center text-muted-foreground">Loading...</div>
            ) : !thread || thread.messages.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">No messages in this conversation</div>
            ) : (
              <div className="flex flex-col gap-3">
                {thread.messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      'group flex max-w-[70%] items-start gap-2 rounded-2xl px-4 py-2.5',
                      message.deleted_at ? 'bg-muted/40' : 'bg-muted'
                    )}
                  >
                    <div className="flex-1">
                      {message.deleted_at ? (
                        <div className="flex items-center gap-2">
                          <span className="text-sm italic text-muted-foreground line-through">{message.body}</span>
                          <Badge variant="destructive">Deleted</Badge>
                        </div>
                      ) : (
                        <div className="text-sm text-foreground">{message.body}</div>
                      )}
                      <div className="mt-1 text-[11px] text-muted-foreground">{formatTime(message.created_at)}</div>
                    </div>
                    {!message.deleted_at && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 shrink-0 p-0 opacity-0 group-hover:opacity-100"
                        disabled={deletingId === message.id}
                        onClick={() => handleDeleteMessage(message.id)}
                        title="Delete message"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main>
      <PageHeader
        title="Messages"
        subtitle="Driver-passenger conversations, visible to admins for support/moderation"
        action={
          <Button variant="outline" className="gap-1.5" disabled={refreshing} onClick={() => loadMessages(true)}>
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
        }
      />

      {error && <p className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Route</TableHead>
              <TableHead>Passenger</TableHead>
              <TableHead>Driver</TableHead>
              <TableHead>Messages</TableHead>
              <TableHead>Last Activity</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Loading...</TableCell></TableRow>
            ) : conversations.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No conversations found</TableCell></TableRow>
            ) : (
              conversations.map((conversation) => (
                <TableRow key={conversation.id} className="cursor-pointer" onClick={() => router.push(`/messages?tripId=${conversation.id}`)}>
                  <TableCell className="font-medium">{conversation.from_location} → {conversation.to_location}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {conversation.users?.first_name || conversation.users?.last_name
                      ? `${conversation.users.first_name || ''} ${conversation.users.last_name || ''}`.trim()
                      : 'N/A'}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {conversation.drivers?.users ? `${conversation.drivers.users.first_name} ${conversation.drivers.users.last_name}` : 'N/A'}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{conversation.messageCount}</TableCell>
                  <TableCell className="text-muted-foreground">{formatTime(conversation.lastMessageAt)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </main>
  );
}
