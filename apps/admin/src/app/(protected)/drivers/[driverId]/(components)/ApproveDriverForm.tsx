'use client';

import { useState, useEffect } from 'react';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { useRouter } from 'next/navigation';

export function ApproveDriverForm({ driverId }: { driverId: string }) {
  const [loading, setLoading] = useState(false);
  const [action, setAction] = useState<'approve' | 'reject' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const getUser = async () => {
      const supabase = createBrowserSupabase();
      const { data: { user } } = await supabase.auth.getUser();
      setUserId(user?.id || null);
    };
    getUser();
  }, []);

  const handleApprove = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!userId) {
      setError('Not authenticated');
      return;
    }

    if (loading) return;
    setAction('approve');
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch(`/api/drivers/${driverId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({}),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to approve');
      }

      setMessage('✓ Driver approved successfully! Redirecting...');
      setTimeout(() => {
        router.push('/drivers');
      }, 2000);
    } catch (err) {
      console.error('[ApproveForm] Approval error:', err);
      setError(err instanceof Error ? err.message : 'Approval failed');
      setLoading(false);
      setAction(null);
    }
  };

  const handleReject = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!userId) {
      setError('Not authenticated');
      return;
    }

    if (!rejectionReason.trim()) {
      setError('Please provide a rejection reason');
      return;
    }

    if (loading) return;
    setAction('reject');
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch(`/api/drivers/${driverId}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rejectionReason }),
        credentials: 'include',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to reject');
      }

      setMessage('✓ Driver rejected. Redirecting...');
      setTimeout(() => {
        router.push('/drivers');
      }, 2000);
    } catch (err) {
      console.error('[RejectForm] Rejection error:', err);
      setError(err instanceof Error ? err.message : 'Rejection failed');
      setLoading(false);
      setAction(null);
    }
  };

  return (
    <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '4px' }}>
      <h2 style={{ marginTop: 0, fontSize: '18px', fontWeight: 'bold', marginBottom: '20px' }}>
        Decision
      </h2>

      {message && (
        <div style={{ color: '#4caf50', padding: '12px', backgroundColor: '#e8f5e9', borderRadius: '4px', marginBottom: '20px' }}>
          {message}
        </div>
      )}

      {error && (
        <div style={{ color: '#d32f2f', padding: '12px', backgroundColor: '#ffebee', borderRadius: '4px', marginBottom: '20px' }}>
          {error}
        </div>
      )}

      <div style={{ marginBottom: '20px' }}>
        <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '500' }}>
          Rejection Reason (required if rejecting)
        </label>
        <textarea
          value={rejectionReason}
          onChange={(e) => setRejectionReason(e.target.value)}
          placeholder="Explain why the documents are being rejected..."
          disabled={loading}
          style={{
            width: '100%',
            minHeight: '100px',
            padding: '10px',
            border: '1px solid #ddd',
            borderRadius: '4px',
            fontSize: '14px',
            fontFamily: 'inherit',
            boxSizing: 'border-box',
            opacity: loading ? 0.6 : 1,
          }}
        />
      </div>

      <div style={{ display: 'flex', gap: '10px' }}>
        <button
          type="button"
          onClick={handleApprove}
          disabled={loading || !userId}
          style={{
            padding: '12px 24px',
            backgroundColor: '#4caf50',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            fontSize: '14px',
            fontWeight: '600',
            cursor: loading || !userId ? 'not-allowed' : 'pointer',
            opacity: loading || !userId ? 0.7 : 1,
          }}
        >
          {loading && action === 'approve' ? 'Processing...' : 'Approve Driver'}
        </button>
        <button
          type="button"
          onClick={handleReject}
          disabled={loading || !userId}
          style={{
            padding: '12px 24px',
            backgroundColor: '#d32f2f',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            fontSize: '14px',
            fontWeight: '600',
            cursor: loading || !userId ? 'not-allowed' : 'pointer',
            opacity: loading || !userId ? 0.7 : 1,
          }}
        >
          {loading && action === 'reject' ? 'Processing...' : 'Reject Driver'}
        </button>
      </div>
    </div>
  );
}
