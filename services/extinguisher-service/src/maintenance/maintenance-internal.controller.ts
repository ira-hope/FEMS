// Internal maintenance history for reports.
import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ServiceAuthGuard } from '@fems/shared';
import { MaintenanceService } from './maintenance.service';

@ApiTags('internal')
@Controller('internal/maintenance')
@UseGuards(ServiceAuthGuard)
/** Service-key routes consumed by report-service. */
export class MaintenanceInternalController {
  constructor(private readonly maintenanceService: MaintenanceService) {}

  // Paginated logs for report-service export.
  @Get()
  list(@Query('page') page = '1', @Query('limit') limit = '500') {
    return this.maintenanceService.findAllForReport(Number(page), Number(limit));
  }
}
