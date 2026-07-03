import { requireAdmin } from '@/lib/supabase/admin-guard';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const { serviceClient } = await requireAdmin();

    const { data: drivers, error } = await serviceClient
      .from('drivers')
      .select('*, user:users(*), driver_documents(*)')
      .eq('verified', false)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return NextResponse.json({ drivers });
  } catch (error) {
    console.error('Error fetching pending drivers:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch drivers' },
      { status: 401 }
    );
  }
}
