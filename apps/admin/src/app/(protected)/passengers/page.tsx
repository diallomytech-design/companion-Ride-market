import React from 'react';
import Link from 'next/link';
import { createServiceRoleSupabase } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/supabase/admin-guard';

async function getPassengers() {
  await requireAdmin();
  const supabase = createServiceRoleSupabase();

  const { data, error } = await supabase
    .from('users')
    .select('id, email, first_name, last_name, avatar_url, created_at')
    .neq('role', 'admin')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export default async function PassengersPage() {
  const passengers = await getPassengers();

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Passengers</h1>
              <p className="text-gray-600 mt-1">Manage passenger accounts and monitor activity</p>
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
        {passengers.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-500">No passengers found</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Name</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Email</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Joined</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {passengers.map((passenger: any) => (
                  <tr key={passenger.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {passenger.avatar_url && (
                          <img
                            src={passenger.avatar_url}
                            alt={passenger.first_name}
                            className="w-10 h-10 rounded-full"
                          />
                        )}
                        <div>
                          <p className="font-medium text-gray-900">
                            {passenger.first_name} {passenger.last_name}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-600">{passenger.email}</td>
                    <td className="px-6 py-4 text-gray-600 text-sm">
                      {new Date(passenger.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <button className="text-blue-600 hover:text-blue-900 text-sm font-medium">
                        View Details
                      </button>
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
