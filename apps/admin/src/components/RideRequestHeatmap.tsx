'use client';

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import 'leaflet.heat';
import { useCallback, useEffect, useState } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { useAutoRefresh } from '@/hooks/useAutoRefresh';
import { CITY_CENTROIDS } from '@/lib/cityCentroids';

interface HeatPoint {
  city: string;
  state: string;
  lat: number;
  lng: number;
  count: number;
}

// Only NJ/NY/Philadelphia centroids — matches admin_ride_request_heatmap()'s
// scope filter — used purely to frame the map's initial view.
const IN_SCOPE_CENTROIDS = Object.entries(CITY_CENTROIDS)
  .filter(([key]) => key.endsWith('|NJ') || key.endsWith('|NY') || key === 'Philadelphia|PA')
  .map(([, value]) => value);

function formatHour(hour: number | null) {
  if (hour === null) return 'All Day';
  const period = hour < 12 ? 'AM' : 'PM';
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display} ${period}`;
}

function HeatLayer({ points }: { points: HeatPoint[] }) {
  const map = useMap();

  useEffect(() => {
    if (points.length === 0) return;
    const heatPoints: [number, number, number][] = points.map((p) => [p.lat, p.lng, p.count]);
    const layer = L.heatLayer(heatPoints, { radius: 35, blur: 25, maxZoom: 10 }).addTo(map);
    return () => {
      map.removeLayer(layer);
    };
  }, [map, points]);

  return null;
}

// Frames the map over exactly the in-scope area on mount, rather than a
// fixed center/zoom, so it stays correct if the centroid list ever changes.
function FitBounds() {
  const map = useMap();

  useEffect(() => {
    const bounds = L.latLngBounds(IN_SCOPE_CENTROIDS.map((c) => [c.lat, c.lng] as [number, number]));
    map.fitBounds(bounds, { padding: [30, 30] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  return null;
}

export default function RideRequestHeatmap() {
  const [hour, setHour] = useState<number | null>(null);
  const [points, setPoints] = useState<HeatPoint[]>([]);
  const [loading, setLoading] = useState(true);

  const loadPoints = useCallback((selectedHour: number | null) => {
    setLoading(true);
    const query = selectedHour !== null ? `?hour=${selectedHour}` : '';
    fetch(`/api/dashboard/heatmap${query}`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => setPoints(data.points || []))
      .catch((err) => console.error('Error fetching heatmap:', err))
      .finally(() => setLoading(false));
  }, []);

  // Debounced fetch whenever the selected hour changes (also covers the
  // initial "All Day" load) — avoids firing a request per tick of slider drag.
  useEffect(() => {
    const timeout = setTimeout(() => loadPoints(hour), 250);
    return () => clearTimeout(timeout);
  }, [hour, loadPoints]);

  // Periodic/focus refresh for whichever hour is currently selected. Ride
  // request density is historical/slow-moving, so 60s (matching the
  // dashboard stats card) is plenty — no need to re-run the full
  // ride_offers/rides join every 15s.
  useAutoRefresh(() => loadPoints(hour), 60_000);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ride Request Density — {formatHour(hour)}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[420px] overflow-hidden rounded-md">
          <MapContainer
            center={[40.75, -74.5]}
            zoom={7}
            scrollWheelZoom={false}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <FitBounds />
            <HeatLayer points={points} />
          </MapContainer>
        </div>

        <div className="mt-4 flex items-center gap-4">
          <button
            type="button"
            onClick={() => setHour(null)}
            className={`shrink-0 rounded-md border px-3 py-1.5 text-sm font-medium ${
              hour === null ? 'border-primary bg-primary text-primary-foreground' : 'border-border'
            }`}
          >
            All Day
          </button>
          <input
            type="range"
            min={0}
            max={23}
            step={1}
            value={hour ?? 0}
            onChange={(e) => setHour(Number(e.target.value))}
            className="flex-1"
          />
          <span className="w-16 shrink-0 text-right text-sm font-medium text-muted-foreground">
            {formatHour(hour)}
          </span>
        </div>
        {loading && <p className="mt-2 text-xs text-muted-foreground">Loading...</p>}
        {!loading && points.length === 0 && (
          <p className="mt-2 text-xs text-muted-foreground">No ride requests for this selection.</p>
        )}
      </CardContent>
    </Card>
  );
}
