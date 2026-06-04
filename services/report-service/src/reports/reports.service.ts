// Aggregate data from extinguisher service and export.
import { Injectable, Logger } from '@nestjs/common';
import { ExtinguisherClient } from '../clients/extinguisher.client';
import { ReportQueryDto } from './dto/report-query.dto';
import { ExportResult, ExportService } from './export.service';
import { ReportFormat } from './enums/report-format.enum';
import {
  EXTINGUISHER_EXPIRING_COLUMNS,
  EXTINGUISHER_REPORT_COLUMNS,
  MAINTENANCE_REPORT_COLUMNS,
  mapExtinguisherReportRows,
  mapMaintenanceReportRows,
  pickColumns,
} from './report-row-mappers';

@Injectable()
export class ReportsService {
  private readonly logger = new Logger(ReportsService.name);

  constructor(
    private readonly extinguisherClient: ExtinguisherClient,
    private readonly exportService: ExportService,
  ) {}

  async expiredExtinguishers(query: ReportQueryDto): Promise<ExportResult> {
    const raw = await this.extinguisherClient.getExpired();
    const rows = pickColumns(
      mapExtinguisherReportRows(raw),
      EXTINGUISHER_REPORT_COLUMNS,
    );
    return this.respond('expired-extinguishers', rows, query.format ?? ReportFormat.CSV);
  }

  async expiringSoon(query: ReportQueryDto): Promise<ExportResult> {
    const raw = await this.extinguisherClient.getExpiringSoon();
    const rows = pickColumns(
      mapExtinguisherReportRows(raw, { includeDaysUntilExpiry: true }),
      EXTINGUISHER_EXPIRING_COLUMNS,
    );
    return this.respond('expiring-soon', rows, query.format ?? ReportFormat.CSV);
  }

  async extinguisherStock(period: 'day' | 'month' | 'year' = 'day') {
    return this.extinguisherClient.getStockSummary(period);
  }

  async inspectionStatus() {
    return this.extinguisherClient.getInspectionStatusSummary();
  }

  async maintenanceHistory(query: ReportQueryDto): Promise<ExportResult> {
    const raw = await this.extinguisherClient.getAllMaintenanceHistory();
    const rows = pickColumns(mapMaintenanceReportRows(raw), MAINTENANCE_REPORT_COLUMNS);
    return this.respond('maintenance-history', rows, query.format ?? ReportFormat.CSV);
  }

  async dashboardSummary() {
    const [expired, expiring, stockDay, stockMonth, stockYear, inspectionStatus, maintenance] =
      await Promise.all([
        this.safeRows('expired', () => this.extinguisherClient.getExpired()),
        this.safeRows('expiring', () => this.extinguisherClient.getExpiringSoon()),
        this.safe('stock day', () => this.extinguisherClient.getStockSummary('day')),
        this.safe('stock month', () => this.extinguisherClient.getStockSummary('month')),
        this.safe('stock year', () => this.extinguisherClient.getStockSummary('year')),
        this.safe('inspections', () => this.extinguisherClient.getInspectionStatusSummary()),
        this.safeRows('maintenance', () =>
          this.extinguisherClient.getMaintenanceHistory(1, 20),
        ),
      ]);

    return {
      charts: {
        expiredCount: expired.length,
        expiringSoonCount: expiring.length,
        totalInStock: (stockDay as { totalInStock?: number })?.totalInStock ?? 0,
        scheduledInspections:
          (inspectionStatus as { SCHEDULED?: number })?.SCHEDULED ?? 0,
        completedInspections:
          (inspectionStatus as { COMPLETED?: number })?.COMPLETED ?? 0,
        recentMaintenanceLogs: maintenance.length,
      },
      stock: {
        day: stockDay,
        month: stockMonth,
        year: stockYear,
      },
      inspectionStatus,
      breakdown: {
        expiredByMonth: this.groupByMonth(expired, 'expiryDate'),
      },
      recentMaintenance: mapMaintenanceReportRows(maintenance).slice(0, 10),
      generatedAt: new Date().toISOString(),
    };
  }

  private async safeRows(
    label: string,
    fetcher: () => Promise<Record<string, unknown>[]>,
  ): Promise<Record<string, unknown>[]> {
    try {
      return await fetcher();
    } catch (error) {
      this.logger.warn(`${label}: ${(error as Error).message}`);
      return [];
    }
  }

  private async safe<T>(label: string, fetcher: () => Promise<T>): Promise<T | Record<string, never>> {
    try {
      return await fetcher();
    } catch (error) {
      this.logger.warn(`${label}: ${(error as Error).message}`);
      return {};
    }
  }

  private async respond(
    title: string,
    rows: Record<string, unknown>[],
    format: ReportFormat,
  ): Promise<ExportResult> {
    return this.exportService.export(title, rows, format);
  }

  private groupByMonth(rows: Record<string, unknown>[], dateField: string) {
    return rows.reduce<Record<string, number>>((acc, row) => {
      const raw = row[dateField];
      const key =
        raw instanceof Date
          ? `${raw.getFullYear()}-${String(raw.getMonth() + 1).padStart(2, '0')}`
          : String(raw ?? 'unknown').slice(0, 7);
      acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    }, {});
  }
}
