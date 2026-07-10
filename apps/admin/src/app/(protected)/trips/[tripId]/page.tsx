'use client';

import { useCallback, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { statusVariant, statusLabel } from '@/lib/status';
import { useAutoRefresh } from '@/hooks/useAutoRefresh';

interface TripDetail {
  id: string;
  reference_code: string;
  from_location: string;
  to_location: string;
  departure_time: string;
  arrival_time: string | null;
  final_price: number;
  status: string;
  rating: number | null;
  review: string | null;
  cancelled_by: 'passenger' | 'driver' | null;
  cancellation_reason: string | null;
  completed_at: string | null;
  created_at: string;
  users: { first_name: string; last_name: string; email: string; avatar_url: string | null } | null;
  drivers: {
    vehicle_type: string;
    license_plate: string;
    rating: number;
    users: { first_name: string; last_name: string; email: string; avatar_url: string | null } | null;
  } | null;
}

function formatDateTime(dateString: string | null) {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function TripDetailPage() {
  const params = useParams();
  const router = useRouter();
  const tripId = params.tripId as string;

  const [trip, setTrip] = useState<TripDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTrip = useCallback(() => {
    fetch(`/api/trips/${tripId}`, { cache: 'no-store' })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) return setError(data.error || 'Failed to fetch trip');
        setError(null);
        setTrip(data);
      })
      .catch(() => setError('Failed to fetch trip'))
      .finally(() => setLoading(false));
  }, [tripId]);

  useAutoRefresh(loadTrip);

  if (loading) {
    return <main className="text-center text-muted-foreground">Loading...</main>;
  }

  if (error || !trip) {
    return (
      <main>
        <p className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          {error || 'Trip not found'}
        </p>
        <Button variant="outline" onClick={() => router.push('/trips')}>
          <ArrowLeft className="h-4 w-4 mr-1.5" />
          Back to Trips
        </Button>
      </main>
    );
  }

  const passengerName = [trip.users?.first_name, trip.users?.last_name].filter(Boolean).join(' ') || 'Unknown';
  const driverName =
    [trip.drivers?.users?.first_name, trip.drivers?.users?.last_name].filter(Boolean).join(' ') || 'Unknown';

  return (
    <main>
      <PageHeader
        title="Trip Details"
        subtitle={`${trip.reference_code} · ${trip.from_location} → ${trip.to_location}`}
        action={
          <Button variant="outline" onClick={() => router.push('/trips')}>
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Back to Trips
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Trip Info</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Trip #</span>
              <span className="font-mono font-medium">{trip.reference_code}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status</span>
              <Badge variant={statusVariant(trip.status)}>{statusLabel(trip.status)}</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Route</span>
              <span className="font-medium">{trip.from_location} → {trip.to_location}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Departure</span>
              <span>{formatDateTime(trip.departure_time)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Arrival</span>
              <span>{formatDateTime(trip.arrival_time)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Fare</span>
              <span className="font-medium">${Number(trip.final_price).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Booked</span>
              <span>{formatDateTime(trip.created_at)}</span>
            </div>
            {trip.status === 'completed' && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Completed</span>
                <span>{formatDateTime(trip.completed_at)}</span>
              </div>
            )}
            {trip.status === 'cancelled' && (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Cancelled by</span>
                  <span className="font-medium capitalize">{trip.cancelled_by || 'Unknown'}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground shrink-0">Reason</span>
                  <span className="text-right">{trip.cancellation_reason || 'No reason provided'}</span>
                </div>
              </>
            )}
            {trip.rating && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Rating</span>
                <span>{'⭐'.repeat(trip.rating)}</span>
              </div>
            )}
            {trip.review && (
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground shrink-0">Review</span>
                <span className="text-right">{trip.review}</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Passenger</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Name</span>
              <span className="font-medium">{passengerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Email</span>
              <span>{trip.users?.email || 'N/A'}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Driver</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Name</span>
              <span className="font-medium">{driverName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Email</span>
              <span>{trip.drivers?.users?.email || 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Vehicle</span>
              <span>{trip.drivers?.vehicle_type || 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Plate</span>
              <span>{trip.drivers?.license_plate || 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Driver Rating</span>
              <span>{trip.drivers?.rating ? `⭐ ${trip.drivers.rating.toFixed(1)}` : 'N/A'}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
