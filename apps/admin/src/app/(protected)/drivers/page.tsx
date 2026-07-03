import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase/admin-guard';

export default async function DriversPage() {
  const { serviceClient } = await requireAdmin();

  const { data: drivers, error } = await serviceClient
    .from('drivers')
    .select('id, user_id, vehicle_type, license_plate, verified, users(first_name, last_name, email)')
    .eq('verified', false)
    .order('created_at', { ascending: false });

  if (error) {
    return (
      <main className="min-h-screen bg-gray-50">
        <div className="bg-white border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-6 py-8">
            <Link href="/">
              <button className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg">
                ← Back to Dashboard
              </button>
            </Link>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-800">Error loading drivers: {error.message}</p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Driver Verification</h1>
              <p className="text-gray-600 mt-1">Review and approve pending driver documents</p>
            </div>
            <Link href="/">
              <button className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg">
                ← Back to Dashboard
              </button>
            </Link>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {!drivers || drivers.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-500 mb-4">✓ No pending driver verifications</p>
            <p className="text-sm text-gray-400">All drivers have been verified or are currently under review</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="px-6 py-4 bg-red-50 border-b border-red-200">
              <p className="text-red-800 font-medium">⚠ {drivers.length} pending verification{drivers.length !== 1 ? 's' : ''}</p>
            </div>
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Driver Name</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Email</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Vehicle</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">License Plate</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {drivers.map((driver: any) => (
                  <tr key={driver.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">
                      {driver.users?.first_name} {driver.users?.last_name}
                    </td>
                    <td className="px-6 py-4 text-gray-600">{driver.users?.email}</td>
                    <td className="px-6 py-4 text-gray-600 capitalize">{driver.vehicle_type}</td>
                    <td className="px-6 py-4 text-gray-600 font-mono">{driver.license_plate}</td>
                    <td className="px-6 py-4">
                      <Link href={`/drivers/${driver.id}`}>
                        <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium">
                          Review Documents →
                        </button>
                      </Link>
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
