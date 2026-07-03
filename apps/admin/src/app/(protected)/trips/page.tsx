import React from 'react';
import Link from 'next/link';
import { createServiceRoleSupabase } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/supabase/admin-guard';

async function getTrips() {
  await requireAdmin();
  const supabase = createServiceRoleSupabase();

  const { data, error } = await supabase
    .from('trips')
    .select(
      `id, status, created_at,
       rides(from_location, to_location, price_per_seat),
       driver:rides(drivers(first_name, last_name)),
       passengers(first_name, last_name)`
    )
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) throw error;
  return data || [];
}

export default async function TripsPage() {
  const trips = await getTrips();

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'in_progress':
        return 'bg-blue-100 text-blue-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Trips & History</h1>
              <p className="text-gray-600 mt-1">View completed trips and transaction history</p>
            </div>
            <Link href="/drivers">
              <button className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg">
                ← Back to Dashboard
              </button>
            </Link>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {trips.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-500">No trips found</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Route</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Passengers</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Date</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Fare</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {trips.map((trip: any) => (
                  <tr key={trip.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900">
                        {trip.rides?.[0]?.from_location || 'N/A'}
                      </p>
                      <p className="text-sm text-gray-600">
                        → {trip.rides?.[0]?.to_location || 'N/A'}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {trip.passengers?.first_name} {trip.passengers?.last_name}
                    </td>
                    <td className="px-6 py-4 text-gray-600 text-sm">
                      {new Date(trip.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 font-semibold text-gray-900">
                      ${(trip.rides?.[0]?.price_per_seat || 0).toFixed(2)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(trip.status)}`}
                      >
                        {trip.status.replace('_', ' ').toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
