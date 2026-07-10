'use client';

import { useState } from 'react';
import { FileText, Download } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface ReportConfig {
  type: string;
  title: string;
  description: string;
  color: string;
}

const REPORTS: ReportConfig[] = [
  { type: 'revenue', title: 'Revenue Report', description: 'All revenue and transaction data', color: 'text-blue-500 bg-blue-500/10' },
  { type: 'drivers', title: 'Drivers Report', description: 'Driver performance and details', color: 'text-teal-500 bg-teal-500/10' },
  { type: 'passengers', title: 'Passengers Report', description: 'Passenger activity and stats', color: 'text-purple-500 bg-purple-500/10' },
  { type: 'trips', title: 'Trips Report', description: 'All trip records and routes', color: 'text-amber-500 bg-amber-500/10' },
  { type: 'bookings', title: 'Bookings Report', description: 'Booking history and status', color: 'text-rose-500 bg-rose-500/10' },
  { type: 'commissions', title: 'Commissions Report', description: 'Platform commission breakdown', color: 'text-pink-500 bg-pink-500/10' },
];

export default function ReportsPage() {
  const [loadingType, setLoadingType] = useState<string | null>(null);

  const handleExport = async (report: ReportConfig, format: 'csv' | 'excel' | 'pdf') => {
    setLoadingType(`${report.type}-${format}`);
    try {
      const res = await fetch(`/api/reports/${report.type}`);
      const rows = await res.json();
      if (!res.ok || !Array.isArray(rows) || rows.length === 0) {
        alert('No data available for this report');
        return;
      }
      const filenameBase = `${report.type}-report-${new Date().toISOString().slice(0, 10)}`;
      // Lazy-loaded: xlsx/jspdf/jspdf-autotable are only needed once an
      // admin actually clicks an export button, not as part of this page's
      // initial bundle (this was the single largest contributor to the
      // Reports page's bundle size).
      const { exportCSV, exportExcel, exportPDF } = await import('@/lib/exportUtils');
      if (format === 'csv') exportCSV(`${filenameBase}.csv`, rows);
      else if (format === 'excel') exportExcel(`${filenameBase}.xlsx`, rows);
      else exportPDF(`${filenameBase}.pdf`, report.title, rows);
    } catch (err) {
      console.error('Export failed:', err);
      alert('Failed to generate report');
    } finally {
      setLoadingType(null);
    }
  };

  return (
    <main>
      <PageHeader title="Reports" subtitle="Generate and export platform reports" />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {REPORTS.map((report) => (
          <Card key={report.type}>
            <CardContent className="p-5">
              <div className="mb-4 flex items-start gap-3">
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${report.color}`}>
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-semibold text-foreground">{report.title}</div>
                  <div className="text-sm text-muted-foreground">{report.description}</div>
                </div>
              </div>
              <div className="flex gap-2">
                {(['csv', 'excel', 'pdf'] as const).map((format) => (
                  <Button
                    key={format}
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    disabled={loadingType === `${report.type}-${format}`}
                    onClick={() => handleExport(report, format)}
                  >
                    <Download className="h-3.5 w-3.5" />
                    {format.toUpperCase()}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </main>
  );
}
