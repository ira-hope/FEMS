// Inspection create and query logic.
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { paginate, PaginatedResult, UserRole } from '@fems/shared';
import { Repository } from 'typeorm';
import { ExtinguishersService } from '../extinguishers/services/extinguishers.service';
import { CreateInspectionDto, UpdateInspectionDto } from './dto/create-inspection.dto';
import { InspectionStatus } from './entities/inspection-status.enum';
import { Inspection } from './entities/inspection.entity';
import { assertValidScheduledAt } from './validators/scheduled-at.util';

@Injectable()
export class InspectionsService {
  constructor(
    @InjectRepository(Inspection)
    private readonly repo: Repository<Inspection>,
    private readonly extinguishersService: ExtinguishersService,
  ) {}

  // Schedule inspection after verifying extinguisher access.
  async create(
    userId: string,
    role: UserRole,
    dto: CreateInspectionDto,
  ): Promise<Inspection> {
    const isStaff = role === UserRole.ADMIN || role === UserRole.INSPECTOR;
    await this.extinguishersService.findByIdForUser(dto.extinguisherId, userId, isStaff);

    if (!dto.assignedInspectorId) {
      throw new BadRequestException('Select an inspector to notify for this inspection.');
    }

    const scheduledAt = assertValidScheduledAt(dto.scheduledAt);
    const inspection = this.repo.create({
      extinguisherId: dto.extinguisherId,
      scheduledByUserId: userId,
      scheduledAt,
      assignedInspectorId: dto.assignedInspectorId,
      notes: dto.notes ?? null,
      status: InspectionStatus.SCHEDULED,
    });
    return this.repo.save(inspection);
  }

  // Role-scoped list: users see their requests; inspectors only assigned visits.
  async findAll(
    userId: string,
    role: UserRole,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<Inspection>> {
    const qb = this.repo.createQueryBuilder('i').orderBy('i.scheduledAt', 'ASC');

    if (role === UserRole.USER) {
      qb.andWhere('i.scheduledByUserId = :userId', { userId });
    } else if (role === UserRole.INSPECTOR) {
      qb.andWhere('i.assignedInspectorId = :userId', { userId });
    }

    const [data, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return paginate(data, total, page, limit);
  }

  async findById(id: string): Promise<Inspection> {
    const row = await this.repo.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Inspection not found');
    return row;
  }

  async findByIdForUser(id: string, userId: string, role: UserRole): Promise<Inspection> {
    const inspection = await this.findById(id);
    this.assertCanAccess(inspection, userId, role);
    return inspection;
  }

  // Reschedule or reassign before completion.
  async update(
    id: string,
    userId: string,
    role: UserRole,
    dto: UpdateInspectionDto,
  ): Promise<Inspection> {
    const inspection = await this.findByIdForUser(id, userId, role);
    this.assertCanModify(inspection, userId, role);

    if (dto.scheduledAt) {
      inspection.scheduledAt = assertValidScheduledAt(dto.scheduledAt);
    }
    if (dto.assignedInspectorId !== undefined) {
      inspection.assignedInspectorId = dto.assignedInspectorId;
    }
    if (dto.notes !== undefined) inspection.notes = dto.notes;

    return this.repo.save(inspection);
  }

  // Inspector marks work done; enforces assignment when set.
  async complete(id: string, userId: string, role: UserRole): Promise<Inspection> {
    const inspection = await this.findByIdForUser(id, userId, role);
    if (role !== UserRole.ADMIN && role !== UserRole.INSPECTOR) {
      throw new ForbiddenException('Only inspectors can complete inspections');
    }
    if (
      role === UserRole.INSPECTOR &&
      inspection.assignedInspectorId &&
      inspection.assignedInspectorId !== userId
    ) {
      throw new ForbiddenException('This inspection is assigned to another inspector');
    }
    inspection.status = InspectionStatus.COMPLETED;
    return this.repo.save(inspection);
  }

  // Set CANCELLED when caller is allowed to modify.
  async cancel(id: string, userId: string, role: UserRole): Promise<Inspection> {
    const inspection = await this.findByIdForUser(id, userId, role);
    this.assertCanModify(inspection, userId, role);
    inspection.status = InspectionStatus.CANCELLED;
    return this.repo.save(inspection);
  }

  // Count inspections per status for internal reports.
  async statusSummary() {
    const rows = await this.repo
      .createQueryBuilder('i')
      .select('i.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('i.status')
      .getRawMany<{ status: string; count: string }>();

    const summary: Record<string, number> = {
      SCHEDULED: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };
    for (const row of rows) {
      summary[row.status] = Number(row.count);
    }
    return summary;
  }

  private assertCanAccess(inspection: Inspection, userId: string, role: UserRole) {
    if (role === UserRole.ADMIN) return;
    if (role === UserRole.USER && inspection.scheduledByUserId === userId) return;
    if (role === UserRole.INSPECTOR && inspection.assignedInspectorId === userId) return;
    throw new ForbiddenException('You do not have access to this inspection');
  }

  // Admin always; user on own requests; inspector only when assigned.
  private assertCanModify(inspection: Inspection, userId: string, role: UserRole) {
    this.assertCanAccess(inspection, userId, role);
    if (role === UserRole.INSPECTOR && inspection.status !== InspectionStatus.SCHEDULED) {
      throw new ForbiddenException('Only scheduled inspections can be updated');
    }
  }
}
