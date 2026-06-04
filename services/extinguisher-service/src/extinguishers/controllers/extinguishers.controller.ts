// REST API for fire extinguisher inventory.
import {
  Body,
  Controller,
  Delete,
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
  Roles,
  RolesGuard,
  UserRole,
} from '@fems/shared';
import {
  AssignUserDto,
  CreateExtinguisherDto,
  UpdateExtinguisherDto,
} from '../dtos/create-extinguisher.dto';
import { ListExtinguishersQueryDto } from '../dtos/list-extinguishers-query.dto';
import { ExtinguishersService } from '../services/extinguishers.service';

@ApiTags('extinguishers')
@Controller('extinguishers')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT')
export class ExtinguishersController {
  constructor(private readonly extinguishersService: ExtinguishersService) {}

  // Admin registers a new unit in inventory.
  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Register a fire extinguisher (admin)' })
  create(@Body() dto: CreateExtinguisherDto) {
    return this.extinguishersService.create(dto);
  }

  // Staff-wide paginated list with filters.
  @Get()
  @Roles(UserRole.ADMIN, UserRole.INSPECTOR)
  @ApiOperation({ summary: 'List all extinguishers (admin, inspector)' })
  findAll(@Query() query: ListExtinguishersQueryDto) {
    return this.extinguishersService.findAll(query.page ?? 1, query.limit ?? 10, {
      status: query.status,
      type: query.type,
      assignedUserId: query.assignedUserId,
      unassigned: query.unassigned,
      expiryFrom: query.expiryFrom,
      expiryTo: query.expiryTo,
      search: query.search,
    });
  }

  // End-user view of assigned units only.
  @Get('mine')
  @Roles(UserRole.USER)
  @ApiOperation({ summary: 'List assigned extinguishers (user)' })
  findMine(@CurrentUser() user: JwtPayload, @Query() query: ListExtinguishersQueryDto) {
    return this.extinguishersService.findForUser(user.sub, query.page ?? 1, query.limit ?? 10, {
      status: query.status,
      type: query.type,
      expiryFrom: query.expiryFrom,
      expiryTo: query.expiryTo,
      search: query.search,
    });
  }

  // Bind unit to end-user for self-service access.
  @Patch(':id/assign')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Assign extinguisher to a user (admin)' })
  assign(@Param('id') id: string, @Body() dto: AssignUserDto) {
    return this.extinguishersService.assignUser(id, dto.userId);
  }

  // Clear assignedUserId without deleting the unit.
  @Patch(':id/unassign')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Remove user assignment from extinguisher (admin)' })
  unassign(@Param('id') id: string) {
    return this.extinguishersService.unassignUser(id);
  }

  // Detail view; users only see units assigned to them.
  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.INSPECTOR, UserRole.USER)
  @ApiOperation({ summary: 'Get extinguisher by id (role-scoped access)' })
  findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    const isStaff = user.role === UserRole.ADMIN || user.role === UserRole.INSPECTOR;
    return this.extinguishersService.findByIdForUser(id, user.sub, isStaff);
  }

  // Partial fields; expiry change recomputes lifecycle status.
  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update extinguisher details (admin)' })
  update(@Param('id') id: string, @Body() dto: UpdateExtinguisherDto) {
    return this.extinguishersService.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Permanently delete an extinguisher (admin)' })
  remove(@Param('id') id: string) {
    return this.extinguishersService.remove(id);
  }
}
