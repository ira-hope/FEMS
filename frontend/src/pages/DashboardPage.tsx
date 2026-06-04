// Role-aware dashboard with summary metrics.
import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { extinguisherService } from '@/services/extinguisherService';
import { inspectionService } from '@/services/inspectionService';
import { reportService } from '@/services/reportService';
import type { DashboardSummary } from '@/types';

export function DashboardPage() {
  // Hooks
  const { isAdmin, isInspector, isUser } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [assignedCount, setAssignedCount] = useState<number | null>(null);
  const [scheduledCount, setScheduledCount] = useState<number | null>(null);

  // Load staff dashboard summary
  useEffect(() => {
    if (isAdmin || isInspector) {
      reportService.dashboardSummary().then(setSummary).catch(() => setSummary(null));
    }
  }, [isAdmin, isInspector]);

  // Load user-specific counts
  useEffect(() => {
    if (!isUser) return;
    Promise.all([
      extinguisherService.listMine({ limit: 1 }),
      inspectionService.list({ limit: 50 }),
    ])
      .then(([extinguishers, inspections]) => {
        setAssignedCount(extinguishers.meta.total);
        setScheduledCount(
          inspections.data.filter((i) => i.status === 'SCHEDULED').length,
        );
      })
      .catch(() => {
        setAssignedCount(null);
        setScheduledCount(null);
      });
  }, [isUser]);

  const cards = summary
    ? [
        { label: 'In stock', value: summary.charts.totalInStock },
        { label: 'Expired', value: summary.charts.expiredCount },
        { label: 'Expiring soon', value: summary.charts.expiringSoonCount },
        { label: 'Scheduled inspections', value: summary.charts.scheduledInspections },
      ]
    : [];

  // Render
  return (
    <div className="space-y-6 p-6">
      <h1 className="font-display text-2xl font-bold uppercase">Dashboard</h1>
      <p className="text-sm text-muted">
        {isAdmin || isInspector
          ? 'System overview — extinguishers, inspections, and maintenance'
          : 'Your assigned extinguishers and scheduled inspections'}
      </p>

      {cards.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((c) => (
            <Card key={c.label} className="p-4">
              <p className="text-xs uppercase tracking-wide text-muted">{c.label}</p>
              <p className="mt-1 text-3xl font-bold">{c.value}</p>
            </Card>
          ))}
        </div>
      )}

      {isUser && assignedCount !== null && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Card className="p-4">
            <p className="text-xs uppercase tracking-wide text-muted">Assigned extinguishers</p>
            <p className="mt-1 text-3xl font-bold">{assignedCount}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs uppercase tracking-wide text-muted">Scheduled inspections</p>
            <p className="mt-1 text-3xl font-bold">{scheduledCount ?? 0}</p>
          </Card>
        </div>
      )}
    </div>
  );
}
