// Maintenance log create and list logic.
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { paginate, PaginatedResult } from '@fems/shared';
import { Repository } from 'typeorm';
import { ExtinguishersService } from '../extinguishers/services/extinguishers.service';
import { CreateMaintenanceDto } from './dto/create-maintenance.dto';
import { MaintenanceLog } from './entities/maintenance-log.entity';
import { assertValidMaintenanceActionDate } from './validators/action-date.util';

@Injectable()
export class MaintenanceService {
  constructor(
    @InjectRepository(MaintenanceLog)
    private readonly repo: Repository<MaintenanceLog>,
    private readonly extinguishersService: ExtinguishersService,
  ) {}

  // Record work performed on a verified extinguisher.
  async create(inspectorId: string, dto: CreateMaintenanceDto): Promise<MaintenanceLog> {
    await this.extinguishersService.findById(dto.extinguisherId);
    const actionDate = assertValidMaintenanceActionDate(dto.actionDate);
    const log = this.repo.create({
      extinguisherId: dto.extinguisherId,
      inspectorId,
      inspectionId: dto.inspectionId ?? null,
      actionTaken: dto.actionTaken,
      actionDate,
      conditionsNoted: dto.conditionsNoted,
    });
    return this.repo.save(log);
  }

  // Global log feed for inspectors and admins.
  async findAll(page: number, limit: number): Promise<PaginatedResult<MaintenanceLog>> {
    const [data, total] = await this.repo.findAndCount({
      skip: (page - 1) * limit,
      take: limit,
      order: { actionDate: 'DESC', createdAt: 'DESC' },
    });
    return paginate(data, total, page, limit);
  }

  /** Maintenance rows with extinguisher serial/location for report exports. */
  async findAllForReport(
    page: number,
    limit: number,
  ): Promise<PaginatedResult<MaintenanceLog & { serialNumber: string; location: string }>> {
    const result = await this.findAll(page, limit);
    const uniqueIds = [...new Set(result.data.map((log) => log.extinguisherId))];
    const extinguisherById = new Map<string, { serialNumber: string; location: string }>();

    await Promise.all(
      uniqueIds.map(async (id) => {
        try {
          const ex = await this.extinguishersService.findById(id);
          extinguisherById.set(id, {
            serialNumber: ex.serialNumber,
            location: ex.location,
          });
        } catch {
          extinguisherById.set(id, { serialNumber: '—', location: '—' });
        }
      }),
    );

    const data = result.data.map((log) => ({
      ...log,
      serialNumber: extinguisherById.get(log.extinguisherId)?.serialNumber ?? '—',
      location: extinguisherById.get(log.extinguisherId)?.location ?? '—',
    }));

    return paginate(data, result.meta.total, page, limit);
  }

  // History for one unit, newest action first.
  async findForExtinguisher(
    extinguisherId: string,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<MaintenanceLog>> {
    const [data, total] = await this.repo.findAndCount({
      where: { extinguisherId },
      skip: (page - 1) * limit,
      take: limit,
      order: { actionDate: 'DESC' },
    });
    return paginate(data, total, page, limit);
  }
}
