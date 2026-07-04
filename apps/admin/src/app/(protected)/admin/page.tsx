import React from 'react';
import Link from 'next/link';
import { createServiceRoleSupabase } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/supabase/admin-guard';

async function getAdmins() {
  await requireAdmin();
  const supabase = createServiceRoleSupabase();

  const { data, error } = await supabase
    .from('admins')
    .select('user_id, role, created_at, users(email)')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export default async function AdminManagementPage() {
  const admins = await getAdmins();

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Admin Management</h1>
              <p className="text-gray-600 mt-1">Create and manage admin accounts</p>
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
        {/* Create Admin Card */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Create New Admin</h2>
          <Link href="/admin/create-admin">
            <button className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">
              + Create Admin Account
            </button>
          </Link>
        </div>

        {/* Admins List */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 bg-gray-50 border-b">
            <h2 className="text-lg font-semibold text-gray-900">Active Admins ({admins.length})</h2>
          </div>

          {admins.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              No admins found
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Email</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Role</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {admins.map((admin: any) => (
                  <tr key={admin.user_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-gray-900 font-medium">{admin.users?.email || 'N/A'}</td>
                    <td className="px-6 py-4">
                      <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-medium">
                        {admin.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-600 text-sm">
                      {new Date(admin.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </main>
  );
}
