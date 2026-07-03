import { requireAdmin } from '@/lib/supabase/admin-guard';
import { ApproveDriverForm } from './(components)/ApproveDriverForm';

export default async function DriverDetailPage({
  params,
}: {
  params: { driverId: string };
}) {
  const { serviceClient } = await requireAdmin();
  const driverId = params.driverId;

  const { data: driver, error: driverError } = await serviceClient
    .from('drivers')
    .select('*, user:users(*)')
    .eq('id', driverId)
    .single();

  if (driverError || !driver) {
    return (
      <div style={{ color: '#d32f2f', padding: '20px', backgroundColor: '#ffebee', borderRadius: '4px' }}>
        Driver not found
      </div>
    );
  }

  const { data: documents, error: docsError } = await serviceClient
    .from('driver_documents')
    .select('*')
    .eq('driver_id', driverId)
    .order('doc_type');

  if (docsError) {
    return (
      <div style={{ color: '#d32f2f', padding: '20px', backgroundColor: '#ffebee', borderRadius: '4px' }}>
        Error loading documents: {docsError.message}
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ marginTop: 0, marginBottom: '30px', fontSize: '28px', fontWeight: 'bold' }}>
        Driver Verification: {driver.user?.first_name} {driver.user?.last_name}
      </h1>

      <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '4px', marginBottom: '30px' }}>
        <h2 style={{ marginTop: 0, fontSize: '18px', fontWeight: 'bold', marginBottom: '15px' }}>
          Vehicle Information
        </h2>
        <p style={{ margin: '8px 0' }}>
          <strong>Vehicle Type:</strong> {driver.vehicle_type}
        </p>
        <p style={{ margin: '8px 0' }}>
          <strong>License Plate:</strong> {driver.license_plate}
        </p>
        <p style={{ margin: '8px 0' }}>
          <strong>Years Active:</strong> {driver.years_active}
        </p>
      </div>

      <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '4px', marginBottom: '30px' }}>
        <h2 style={{ marginTop: 0, fontSize: '18px', fontWeight: 'bold', marginBottom: '15px' }}>
          Required Documents
        </h2>
        {!documents || documents.length === 0 ? (
          <p style={{ color: '#999' }}>No documents submitted yet</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
            {documents.map((doc) => (
              <div
                key={doc.id}
                style={{
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  padding: '15px',
                  backgroundColor: '#f9f9f9',
                }}
              >
                <h3 style={{ marginTop: 0, marginBottom: '10px', fontSize: '16px', fontWeight: 'bold', textTransform: 'capitalize' }}>
                  {doc.doc_type.replace('_', ' ')}
                </h3>
                <p style={{ margin: '8px 0', fontSize: '14px' }}>
                  <strong>Status:</strong> <span style={{ color: doc.status === 'approved' ? '#4caf50' : doc.status === 'rejected' ? '#d32f2f' : '#ff9800', fontWeight: 'bold' }}>
                    {doc.status}
                  </span>
                </p>
                {doc.rejection_reason && (
                  <p style={{ margin: '8px 0', fontSize: '14px', color: '#d32f2f' }}>
                    <strong>Rejection Reason:</strong> {doc.rejection_reason}
                  </p>
                )}
                {doc.status === 'pending' && (
                  <a
                    href={`/api/drivers/${driverId}/documents?docType=${doc.doc_type}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-block',
                      marginTop: '10px',
                      padding: '8px 12px',
                      backgroundColor: '#2196F3',
                      color: 'white',
                      textDecoration: 'none',
                      borderRadius: '4px',
                      fontSize: '12px',
                    }}
                  >
                    View Document
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <ApproveDriverForm driverId={driverId} />
    </div>
  );
}
