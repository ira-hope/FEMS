// REST API for maintenance logs.
import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  JwtAuthGuard,
  JwtPayload,
  PaginationQueryDto,
  Roles,
  RolesGuard,
  UserRole,
} from '@fems/shared';
import { CreateMaintenanceDto } from './dto/create-maintenance.dto';
import { MaintenanceService } from './maintenance.service';

@ApiTags('maintenance')
@Controller('maintenance')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT')
export class MaintenanceController {
  constructor(private readonly maintenanceService: MaintenanceService) {}

  @Post()
  @Roles(UserRole.INSPECTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Log maintenance activity (inspector)' })
  // Persists log with inspector id from JWT.
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateMaintenanceDto) {
    return this.maintenanceService.create(user.sub, dto);
  }

  // Newest maintenance entries across all units.
  @Get()
  @Roles(UserRole.INSPECTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'List all maintenance logs (inspector, admin)' })
  findAll(@Query() query: PaginationQueryDto) {
    return this.maintenanceService.findAll(query.page ?? 1, query.limit ?? 10);
  }

  // Per-unit maintenance timeline.
  @Get('extinguisher/:extinguisherId')
  @Roles(UserRole.INSPECTOR, UserRole.ADMIN, UserRole.USER)
  @ApiOperation({ summary: 'List maintenance logs for one extinguisher' })
  findByExtinguisher(
    @Param('extinguisherId') extinguisherId: string,
    @Query() query: PaginationQueryDto,
  ) {
    return this.maintenanceService.findForExtinguisher(
      extinguisherId,
      query.page ?? 1,
      query.limit ?? 10,
    );
  }
}
