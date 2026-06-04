// Extinguisher CRUD, status, and assignment logic.
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { paginate, PaginatedResult } from '@fems/shared';
import { ExtinguisherFilterOptions } from '../dtos/list-extinguishers-query.dto';
import { CreateExtinguisherDto } from '../dtos/create-extinguisher.dto';
import { UpdateExtinguisherDto } from '../dtos/create-extinguisher.dto';
import { ExtinguisherStatus } from '../entities/extinguisher-status.enum';
import { FireExtinguisher } from '../entities/fire-extinguisher.entity';
import { ExtinguishersRepository } from '../repositories/extinguishers.repository';
import { assertValidExtinguisherDates } from '../validators/extinguisher-date.util';

// Derive ACTIVE / EXPIRING_SOON / EXPIRED from expiry date.
export function computeExtinguisherStatus(
  expiryDate: string,
  referenceDate = new Date(),
): ExtinguisherStatus {
  const today = startOfDay(referenceDate);
  const expiry = startOfDay(new Date(expiryDate));

  if (expiry < today) {
    return ExtinguisherStatus.EXPIRED;
  }

  const daysUntilExpiry = Math.ceil(
    (expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (daysUntilExpiry <= 90) {
    return ExtinguisherStatus.EXPIRING_SOON;
  }

  return ExtinguisherStatus.ACTIVE;
}

// Normalize to local midnight for day-boundary comparisons.
function startOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function isPostgresUniqueViolation(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code: string }).code === '23505'
  );
}

@Injectable()
export class ExtinguishersService {
  constructor(private readonly extinguishersRepo: ExtinguishersRepository) {}

  // Register unit with computed status from expiry date.
  async create(dto: CreateExtinguisherDto): Promise<FireExtinguisher> {
    assertValidExtinguisherDates(dto.installationDate, dto.expiryDate);
    const status = computeExtinguisherStatus(dto.expiryDate);
    const extinguisher = this.extinguishersRepo.create({
      ...dto,
      status,
      assignedUserId: null,
    });
    try {
      return await this.extinguishersRepo.save(extinguisher);
    } catch (err) {
      if (isPostgresUniqueViolation(err)) {
        throw new ConflictException('Serial number already exists');
      }
      throw err;
    }
  }

  // Link extinguisher to an end-user account.
  async assignUser(id: string, userId: string): Promise<FireExtinguisher> {
    const extinguisher = await this.findById(id);
    extinguisher.assignedUserId = userId;
    return this.extinguishersRepo.save(extinguisher);
  }

  // Clear assignment without deleting the record.
  async unassignUser(id: string): Promise<FireExtinguisher> {
    const extinguisher = await this.findById(id);
    extinguisher.assignedUserId = null;
    return this.extinguishersRepo.save(extinguisher);
  }

  // Paginated inventory with optional filters.
  async findAll(
    page: number,
    limit: number,
    filters: ExtinguisherFilterOptions,
  ): Promise<PaginatedResult<FireExtinguisher>> {
    const [data, total] = await this.extinguishersRepo.findPaginated(page, limit, filters);
    return paginate(data, total, page, limit);
  }

  // Same as findAll but scoped to one assigned user.
  async findForUser(
    userId: string,
    page: number,
    limit: number,
    filters: ExtinguisherFilterOptions,
  ): Promise<PaginatedResult<FireExtinguisher>> {
    return this.findAll(page, limit, { ...filters, assignedUserId: userId });
  }

  // Flat list for report-service internal endpoints.
  async findReportByStatus(status: ExtinguisherStatus, limit = 1000) {
    const [data, total] = await this.extinguishersRepo.findPaginated(1, limit, { status });
    return paginate(data, total, 1, limit);
  }

  // Load by id or 404.
  async findById(id: string): Promise<FireExtinguisher> {
    const extinguisher = await this.extinguishersRepo.findById(id);
    if (!extinguisher) {
      throw new NotFoundException('Fire extinguisher not found');
    }
    return extinguisher;
  }

  // Staff see any unit; users only their assigned units.
  async findByIdForUser(id: string, userId: string, isStaff: boolean): Promise<FireExtinguisher> {
    const extinguisher = await this.findById(id);
    if (isStaff) return extinguisher;
    if (extinguisher.assignedUserId !== userId) {
      throw new ForbiddenException('You do not have access to this extinguisher');
    }
    return extinguisher;
  }

  // Partial update; recomputes status when expiry changes.
  async update(id: string, dto: UpdateExtinguisherDto): Promise<FireExtinguisher> {
    const extinguisher = await this.findById(id);

    if (dto.serialNumber !== undefined) extinguisher.serialNumber = dto.serialNumber;
    if (dto.location !== undefined) extinguisher.location = dto.location;
    if (dto.type !== undefined) extinguisher.type = dto.type;
    if (dto.size !== undefined) extinguisher.size = dto.size;
    if (dto.installationDate !== undefined) {
      extinguisher.installationDate = dto.installationDate;
    }
    if (dto.expiryDate !== undefined) {
      extinguisher.expiryDate = dto.expiryDate;
      extinguisher.status = computeExtinguisherStatus(dto.expiryDate);
    }
    if (dto.status !== undefined) extinguisher.status = dto.status;
    if (dto.assignedUserId !== undefined) {
      extinguisher.assignedUserId = dto.assignedUserId;
    }

    assertValidExtinguisherDates(
      extinguisher.installationDate,
      extinguisher.expiryDate,
    );

    return this.extinguishersRepo.save(extinguisher);
  }

  // Hard delete after existence check.
  async remove(id: string): Promise<void> {
    const extinguisher = await this.findById(id);
    await this.extinguishersRepo.remove(extinguisher);
  }

  // KPI: total inventory and units added since period start.
  async stockSummary(period: 'day' | 'month' | 'year') {
    const now = new Date();
    const since = new Date(now);
    if (period === 'day') {
      since.setHours(0, 0, 0, 0);
    } else if (period === 'month') {
      since.setDate(1);
      since.setHours(0, 0, 0, 0);
    } else {
      since.setMonth(0, 1);
      since.setHours(0, 0, 0, 0);
    }

    const [totalInStock, addedInPeriod] = await Promise.all([
      this.extinguishersRepo.countAll(),
      this.extinguishersRepo.countCreatedSince(since),
    ]);

    return { period, totalInStock, addedInPeriod, asOf: now.toISOString() };
  }

  // Full table scan for nightly status cron.
  async findAllForCron(): Promise<FireExtinguisher[]> {
    return this.extinguishersRepo.findAll();
  }

  // Batch persist after cron status updates.
  async saveMany(extinguishers: FireExtinguisher[]): Promise<FireExtinguisher[]> {
    return this.extinguishersRepo.saveMany(extinguishers);
  }
}
