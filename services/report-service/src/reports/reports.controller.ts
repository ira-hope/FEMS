// Report and dashboard export HTTP routes.
import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { JwtAuthGuard, Roles, RolesGuard, UserRole } from '@fems/shared';
import { ReportQueryDto } from './dto/report-query.dto';
import { ExportResult } from './export.service';
import { ReportsService } from './reports.service';

@ApiTags('reports')
@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.INSPECTOR)
@ApiBearerAuth('JWT')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  // File download — expired inventory.
  @Get('expired-extinguishers')
  @ApiOperation({ summary: 'Export report of expired extinguishers (pdf, xlsx, csv)' })
  @ApiProduces('application/pdf', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv')
  async expiredExtinguishers(@Query() query: ReportQueryDto, @Res() res: Response) {
    return this.sendReport(await this.reportsService.expiredExtinguishers(query), res);
  }

  // File download — units expiring within 90 days.
  @Get('expiring-soon')
  @ApiOperation({ summary: 'Export report of extinguishers expiring soon' })
  @ApiProduces('application/pdf', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv')
  async expiringSoon(@Query() query: ReportQueryDto, @Res() res: Response) {
    return this.sendReport(await this.reportsService.expiringSoon(query), res);
  }

  @Get('extinguisher-stock')
  @ApiOperation({ summary: 'Extinguisher stock summary by day, month, or year' })
  extinguisherStock(@Query('period') period: 'day' | 'month' | 'year' = 'day') {
    return this.reportsService.extinguisherStock(period);
  }

  // JSON breakdown for inspection pipeline charts.
  @Get('inspection-status')
  @ApiOperation({ summary: 'Inspection counts grouped by status' })
  inspectionStatus() {
    return this.reportsService.inspectionStatus();
  }

  // File download — paginated maintenance log export.
  @Get('maintenance-history')
  @ApiOperation({ summary: 'Export maintenance history report' })
  @ApiProduces('application/pdf', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv')
  async maintenanceHistory(@Query() query: ReportQueryDto, @Res() res: Response) {
    return this.sendReport(await this.reportsService.maintenanceHistory(query), res);
  }

  // Combined KPI payload for admin home screen.
  @Get('dashboard-summary')
  @ApiOperation({ summary: 'Dashboard KPIs and chart data for admin/inspector home' })
  dashboardSummary() {
    return this.reportsService.dashboardSummary();
  }

  // Set download headers and stream export buffer.
  private sendReport(result: ExportResult, res: Response) {
    res.setHeader('Content-Type', result.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    return res.send(result.buffer);
  }
}
