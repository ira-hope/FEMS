// HTTP calls for dashboard stats and report downloads.
import apiClient from './apiClient';
import type { DashboardSummary, ReportFormat } from '@/types';

export type ReportType =
  | 'expired-extinguishers'
  | 'expiring-soon'
  | 'maintenance-history';

export interface ReportQuery {
  format?: ReportFormat;
  page?: number;
  limit?: number;
}

export const reportService = {
  /** Aggregated dashboard metrics and chart-ready breakdowns. */
  dashboardSummary: () =>
    apiClient.get<DashboardSummary>('/reports/dashboard-summary').then((r) => r.data),

  /** Stock counts grouped by day, month, or year. */
  extinguisherStock: (period: 'day' | 'month' | 'year' = 'day') =>
    apiClient
      .get<Record<string, unknown>>('/reports/extinguisher-stock', { params: { period } })
      .then((r) => r.data),

  /** Inspection counts keyed by status. */
  inspectionStatus: () =>
    apiClient.get<Record<string, number>>('/reports/inspection-status').then((r) => r.data),

  /** Download a report file; parses filename from Content-Disposition when present. */
  downloadReport: async (type: ReportType, params: ReportQuery) => {
    const format = params.format ?? 'csv';
    const exportParams =
      type === 'maintenance-history'
        ? { ...params, format, limit: params.limit ?? 500 }
        : { ...params, format };
    const response = await apiClient.get(`/reports/${type}`, {
      params: exportParams,
      responseType: 'blob',
    });

    const blob = response.data as Blob;
    const disposition = response.headers['content-disposition'] as string | undefined;
    const filenameMatch = disposition?.match(/filename="(.+)"/);
    const filename = filenameMatch?.[1] ?? `${type}.${format}`;
    return { blob, filename };
  },
};
