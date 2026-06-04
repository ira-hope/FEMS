// Internal extinguisher endpoints for other services.
import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ServiceAuthGuard } from '@fems/shared';
import { ExtinguisherStatus } from '../entities/extinguisher-status.enum';
import { ExtinguishersService } from '../services/extinguishers.service';

@ApiTags('internal')
@Controller('internal/extinguishers')
@UseGuards(ServiceAuthGuard)
export class ExtinguishersInternalController {
  constructor(private readonly extinguishersService: ExtinguishersService) {}

  // Service-to-service: all EXPIRED units for reports.
  @Get('expired')
  expired() {
    return this.extinguishersService.findReportByStatus(ExtinguisherStatus.EXPIRED);
  }

  // Service-to-service: EXPIRING_SOON units for reports.
  @Get('expiring')
  expiring() {
    return this.extinguishersService.findReportByStatus(ExtinguisherStatus.EXPIRING_SOON);
  }

  // Inventory KPI for dashboard charts.
  @Get('stock-summary')
  stockSummary(@Query('period') period: 'day' | 'month' | 'year' = 'day') {
    return this.extinguishersService.stockSummary(period);
  }
}
