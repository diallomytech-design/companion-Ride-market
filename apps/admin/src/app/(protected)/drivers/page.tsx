import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase/admin-guard';

export default async function DriversPage() {
  const { serviceClient } = await requireAdmin();

  const { data: drivers, error } = await serviceClient
    .from('drivers')
    .select('id, user_id, vehicle_type, license_plate, verified')
    .eq('verified', false)
    .order('created_at', { ascending: false });

  if (error) {
    return (
      <div style={{ color: '#d32f2f', padding: '20px', backgroundColor: '#ffebee', borderRadius: '4px' }}>
        Error loading drivers: {error.message}
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ marginTop: 0, marginBottom: '30px', fontSize: '28px', fontWeight: 'bold' }}>
        Pending Driver Verifications
      </h1>

      {!drivers || drivers.length === 0 ? (
        <div style={{ padding: '20px', backgroundColor: 'white', borderRadius: '4px', textAlign: 'center', color: '#999' }}>
          No pending driver verifications
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: 'white', borderRadius: '4px', overflow: 'hidden' }}>
            <thead>
              <tr style={{ backgroundColor: '#f5f5f5', borderBottom: '1px solid #ddd' }}>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: 'bold' }}>Vehicle</th>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: 'bold' }}>License Plate</th>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: 'bold' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {drivers.map((driver) => (
                <tr key={driver.id} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '12px' }}>{driver.vehicle_type}</td>
                  <td style={{ padding: '12px' }}>{driver.license_plate}</td>
                  <td style={{ padding: '12px' }}>
                    <Link
                      href={`/drivers/${driver.id}`}
                      style={{
                        padding: '8px 16px',
                        backgroundColor: '#A4FF00',
                        color: '#1F1F1F',
                        textDecoration: 'none',
                        borderRadius: '4px',
                        fontWeight: '600',
                        fontSize: '14px',
                      }}
                    >
                      Review Documents
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
