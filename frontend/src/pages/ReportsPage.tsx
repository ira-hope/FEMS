// Export operational reports in CSV, Excel, or PDF.
import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/DataTable';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Input';
import type { ReportFormat } from '@/types';
import type { ReportType } from '@/services/reportService';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { clearReportError, downloadReport } from '@/store/slices/reportSlice';
import { downloadBlob } from '@/utils';

const reports: { type: ReportType; title: string; description: string }[] = [
  {
    type: 'expired-extinguishers',
    title: 'Expired extinguishers',
    description: 'All extinguishers past expiry date',
  },
  {
    type: 'expiring-soon',
    title: 'Expiring soon',
    description: 'Units approaching expiry within 90 days',
  },
  {
    type: 'maintenance-history',
    title: 'Maintenance history',
    description: 'Inspector maintenance activity log',
  },
];

export function ReportsPage() {
  // Hooks
  const dispatch = useAppDispatch();
  const { downloading, error } = useAppSelector((state) => state.reports);
  const [format, setFormat] = useState<ReportFormat>('csv');
  const [downloadingType, setDownloadingType] = useState<ReportType | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Handlers
  const handleDownload = async (type: ReportType) => {
    dispatch(clearReportError());
    setSuccessMessage(null);
    setDownloadingType(type);

    const result = await dispatch(downloadReport({ type, format }));
    if (downloadReport.fulfilled.match(result)) {
      downloadBlob(result.payload.blob, result.payload.filename);
      setSuccessMessage(`Downloaded ${type}`);
    }
    setDownloadingType(null);
  };

  // Render
  return (
    <div className="space-y-6 p-6">
      <PageHeader title="Reports" description="Export real-time operational reports" />
      {error && <p className="text-sm text-brand-700">{error}</p>}
      {successMessage && <p className="text-sm text-green-700">{successMessage}</p>}

      <Card className="p-4">
        <Select
          label="Format"
          value={format}
          onChange={(e) => setFormat(e.target.value as ReportFormat)}
          options={[
            { value: 'csv', label: 'CSV' },
            { value: 'xlsx', label: 'Excel' },
            { value: 'pdf', label: 'PDF' },
          ]}
        />
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {reports.map((report) => (
          <Card key={report.type} className="flex flex-col p-5">
            <h3 className="font-semibold">{report.title}</h3>
            <p className="mt-1 flex-1 text-sm text-muted">{report.description}</p>
            <Button
              className="mt-4"
              loading={downloading && downloadingType === report.type}
              onClick={() => handleDownload(report.type)}
            >
              Download
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
