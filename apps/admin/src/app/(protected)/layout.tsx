import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase/admin-guard';

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    await requireAdmin();
  } catch (error) {
    console.error('Admin check failed:', error);
    redirect('/login');
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
      <nav style={{ backgroundColor: '#1F1F1F', color: 'white', padding: '20px', marginBottom: '20px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', fontSize: '18px', fontWeight: 'bold' }}>
          Companion Admin
        </div>
      </nav>
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
        {children}
      </div>
    </div>
  );
}
