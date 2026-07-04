'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ApproveDriverForm } from './(components)/ApproveDriverForm';

interface Driver {
  id: string;
  user_id: string;
  vehicle_type: string;
  license_plate: string;
  verified: boolean;
  users?: { first_name: string; last_name: string; email: string };
}

interface Document {
  id: string;
  doc_type: string;
  status: string;
  rejection_reason?: string;
  storage_path: string;
}

export default function DriverDetailPage() {
  const params = useParams();
  const router = useRouter();
  const driverId = params.driverId as string;
  const [driver, setDriver] = useState<Driver | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        console.log('[PAGE] Fetching driver with ID:', driverId);

        const driverUrl = `/api/drivers/${driverId}`;
        console.log('[PAGE] Fetching from URL:', driverUrl);

        const [driverRes, docsRes] = await Promise.all([
          fetch(driverUrl, { credentials: 'include' }),
          fetch(`/api/drivers/${driverId}/documents`, { credentials: 'include' }),
        ]);

        console.log('[PAGE] Driver response status:', driverRes.status);
        console.log('[PAGE] Docs response status:', docsRes.status);

        if (!driverRes.ok) {
          const errorData = await driverRes.json();
          console.error('[PAGE] Driver fetch failed:', errorData);
          throw new Error(`Driver not found: ${errorData.error}`);
        }

        const driverData = await driverRes.json();
        console.log('[PAGE] Driver data received:', driverData);
        setDriver(driverData);

        if (docsRes.ok) {
          const docsData = await docsRes.json();
          setDocuments(Array.isArray(docsData) ? docsData : []);
        }
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Failed to load driver';
        console.error('[PAGE] Error:', errorMsg);
        setError(errorMsg);
      } finally {
        setLoading(false);
      }
    };

    if (driverId) {
      console.log('[PAGE] useEffect triggered with driverId:', driverId);
      fetchData();
    }
  }, [driverId]);

  if (loading) {
    return (
      <main>
        <p style={{ textAlign: 'center', color: '#64748b' }}>Loading...</p>
      </main>
    );
  }

  if (error || !driver) {
    return (
      <main>
        <div style={{
          backgroundColor: '#fee2e2',
          border: '1px solid #fca5a5',
          color: '#991b1b',
          padding: '16px',
          borderRadius: '8px',
          marginBottom: '20px',
        }}>
          {error || 'Driver not found'}
        </div>
        <button
          onClick={() => router.back()}
          style={{
            padding: '10px 20px',
            backgroundColor: '#a1f000',
            color: '#0f172a',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: '600',
          }}
        >
          ← Back
        </button>
      </main>
    );
  }

  return (
    <main>
      <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#0f172a', marginBottom: '8px' }}>
        Driver Verification
      </h1>
      <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '24px' }}>
        {driver.users?.first_name} {driver.users?.last_name}
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '32px' }}>
        <div style={{
          backgroundColor: 'white',
          borderRadius: '12px',
          padding: '20px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        }}>
          <h2 style={{ fontSize: '16px', fontWeight: '600', color: '#0f172a', marginBottom: '16px' }}>Driver Information</h2>
          <div style={{ fontSize: '14px', color: '#64748b', lineHeight: '1.8' }}>
            <p><strong style={{ color: '#0f172a' }}>Email:</strong> {driver.users?.email}</p>
            <p><strong style={{ color: '#0f172a' }}>Vehicle Type:</strong> {driver.vehicle_type}</p>
            <p><strong style={{ color: '#0f172a' }}>License Plate:</strong> {driver.license_plate}</p>
            <p>
              <strong style={{ color: '#0f172a' }}>Status:</strong>{' '}
              <span style={{
                display: 'inline-block',
                padding: '4px 8px',
                borderRadius: '4px',
                backgroundColor: driver.verified ? '#d1fae5' : '#fef3c7',
                color: driver.verified ? '#065f46' : '#92400e',
                fontSize: '12px',
                fontWeight: '600',
              }}>
                {driver.verified ? '✓ Verified' : '⏳ Pending'}
              </span>
            </p>
          </div>
        </div>

        <div style={{
          backgroundColor: 'white',
          borderRadius: '12px',
          padding: '20px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        }}>
          <h2 style={{ fontSize: '16px', fontWeight: '600', color: '#0f172a', marginBottom: '16px' }}>Documents</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {documents.length === 0 ? (
              <p style={{ color: '#94a3b8', fontSize: '14px' }}>No documents uploaded</p>
            ) : (
              documents.map((doc) => (
                <div key={doc.id} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 0',
                  fontSize: '14px',
                }}>
                  <span style={{ color: '#0f172a', fontWeight: '500' }}>
                    {doc.doc_type.replace('_', ' ').toUpperCase()}
                  </span>
                  <span style={{
                    padding: '4px 8px',
                    borderRadius: '4px',
                    fontSize: '12px',
                    fontWeight: '600',
                    backgroundColor: doc.status === 'approved' ? '#d1fae5' : doc.status === 'rejected' ? '#fee2e2' : '#fef3c7',
                    color: doc.status === 'approved' ? '#065f46' : doc.status === 'rejected' ? '#991b1b' : '#92400e',
                  }}>
                    {doc.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Approval Form */}
      <ApproveDriverForm driverId={driverId} />
    </main>
  );
}
