// REST API for extinguisher inspections.
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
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
import { CreateInspectionDto, UpdateInspectionDto } from './dto/create-inspection.dto';
import { InspectionsService } from './inspections.service';

@ApiTags('inspections')
@Controller('inspections')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT')
export class InspectionsController {
  constructor(private readonly inspectionsService: InspectionsService) {}

  // User or admin books a visit for an accessible extinguisher.
  @Post()
  @Roles(UserRole.USER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Schedule an inspection' })
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateInspectionDto) {
    return this.inspectionsService.create(user.sub, user.role, dto);
  }

  @Get()
  @Roles(UserRole.USER, UserRole.INSPECTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'List inspections (filtered by role)' })
  findAll(@CurrentUser() user: JwtPayload, @Query() query: PaginationQueryDto) {
    return this.inspectionsService.findAll(
      user.sub,
      user.role,
      query.page ?? 1,
      query.limit ?? 10,
    );
  }

  @Get(':id')
  @Roles(UserRole.USER, UserRole.INSPECTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get inspection by id' })
  findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.inspectionsService.findByIdForUser(id, user.sub, user.role);
  }

  // Reschedule or reassign while status is SCHEDULED.
  @Patch(':id')
  @Roles(UserRole.USER, UserRole.INSPECTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Update scheduled inspection' })
  update(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdateInspectionDto,
  ) {
    return this.inspectionsService.update(id, user.sub, user.role, dto);
  }

  // Inspector closes out the scheduled visit.
  @Patch(':id/complete')
  @Roles(UserRole.INSPECTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Mark inspection as completed (inspector, admin)' })
  complete(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.inspectionsService.complete(id, user.sub, user.role);
  }

  // Allowed for scheduler, assigned inspector, or admin.
  @Patch(':id/cancel')
  @Roles(UserRole.USER, UserRole.INSPECTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Cancel a scheduled inspection' })
  cancel(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.inspectionsService.cancel(id, user.sub, user.role);
  }
}
