// Internal inspection summary for reports.
import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ServiceAuthGuard } from '@fems/shared';
import { InspectionsService } from './inspections.service';

@ApiTags('internal')
@Controller('internal/inspections')
@UseGuards(ServiceAuthGuard)
/** Service-key routes consumed by report-service. */
export class InspectionsInternalController {
  constructor(private readonly inspectionsService: InspectionsService) {}

  // Aggregated counts by SCHEDULED / COMPLETED / CANCELLED.
  @Get('status-summary')
  statusSummary() {
    return this.inspectionsService.statusSummary();
  }
}
