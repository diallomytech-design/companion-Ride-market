'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Driver {
  id: string;
  user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  vehicle_type: string;
  license_plate: string;
  verified: boolean;
}

export default function DriversPage() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDrivers = async () => {
      try {
        const res = await fetch('/api/drivers/pending', { credentials: 'include' });
        const data = await res.json();
        
        if (res.ok && Array.isArray(data)) {
          setDrivers(data);
        } else if (res.ok) {
          setDrivers([]);
        } else {
          setError(data.error || 'Failed to fetch drivers');
        }
      } catch (err) {
        console.error('Error fetching drivers:', err);
        setError('Failed to fetch drivers');
      } finally {
        setLoading(false);
      }
    };

    fetchDrivers();
  }, []);

  const pendingCount = Array.isArray(drivers) ? drivers.filter((d: Driver) => !d.verified).length : 0;

  return (
    <main>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#0f172a', marginBottom: '8px' }}>Driver Management</h1>
        <p style={{ fontSize: '14px', color: '#64748b' }}>Review and verify pending driver applications</p>
      </div>

      {error && (
        <div style={{
          backgroundColor: '#fee2e2',
          border: '1px solid #fca5a5',
          color: '#991b1b',
          padding: '12px',
          borderRadius: '8px',
          marginBottom: '16px',
          fontSize: '14px',
        }}>
          {error}
        </div>
      )}

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px',
        marginBottom: '24px',
      }}>
        <div style={{
          backgroundColor: 'white',
          padding: '16px',
          borderRadius: '8px',
          borderLeft: '4px solid #f59e0b',
        }}>
          <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>Pending Review</div>
          <div style={{ fontSize: '24px', fontWeight: '700', color: '#0f172a' }}>{loading ? '-' : pendingCount}</div>
        </div>
        <div style={{
          backgroundColor: 'white',
          padding: '16px',
          borderRadius: '8px',
          borderLeft: '4px solid #10b981',
        }}>
          <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>Total Drivers</div>
          <div style={{ fontSize: '24px', fontWeight: '700', color: '#0f172a' }}>{loading ? '-' : drivers.length}</div>
        </div>
      </div>

      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        overflow: 'hidden',
      }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
            <tr>
              <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#64748b' }}>Name</th>
              <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#64748b' }}>Email</th>
              <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#64748b' }}>Vehicle</th>
              <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#64748b' }}>Status</th>
              <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#64748b' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} style={{ padding: '32px', textAlign: 'center', color: '#94a3b8' }}>
                  Loading...
                </td>
              </tr>
            ) : !Array.isArray(drivers) || drivers.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ padding: '32px', textAlign: 'center', color: '#94a3b8' }}>
                  No drivers found
                </td>
              </tr>
            ) : (
              drivers.map((driver: Driver) => (
                <tr key={driver.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '16px', fontSize: '14px', color: '#0f172a', fontWeight: '500' }}>
                    {driver.first_name} {driver.last_name}
                  </td>
                  <td style={{ padding: '16px', fontSize: '14px', color: '#64748b' }}>{driver.email}</td>
                  <td style={{ padding: '16px', fontSize: '14px', color: '#64748b' }}>
                    {driver.vehicle_type} • {driver.license_plate}
                  </td>
                  <td style={{ padding: '16px' }}>
                    <span style={{
                      display: 'inline-block',
                      padding: '4px 12px',
                      borderRadius: '20px',
                      fontSize: '12px',
                      fontWeight: '600',
                      backgroundColor: driver.verified ? '#d1fae5' : '#fef3c7',
                      color: driver.verified ? '#065f46' : '#92400e',
                    }}>
                      {driver.verified ? '✓ Verified' : '⏳ Pending'}
                    </span>
                  </td>
                  <td style={{ padding: '16px' }}>
                    <Link href={`/drivers/${driver.id}`}>
                      <button style={{
                        padding: '8px 16px',
                        backgroundColor: '#a1f000',
                        color: '#0f172a',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontWeight: '600',
                        fontSize: '12px',
                        transition: 'background-color 0.2s',
                      }}
                        onMouseOver={(e) => (e.currentTarget.style.backgroundColor = '#84cc16')}
                        onMouseOut={(e) => (e.currentTarget.style.backgroundColor = '#a1f000')}
                      >
                        Review
                      </button>
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
