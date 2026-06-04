// TypeORM repository wrapper for extinguishers.
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExtinguisherFilterOptions } from '../dtos/list-extinguishers-query.dto';
import { FireExtinguisher } from '../entities/fire-extinguisher.entity';

@Injectable()
export class ExtinguishersRepository {
  constructor(
    @InjectRepository(FireExtinguisher)
    private readonly repo: Repository<FireExtinguisher>,
  ) {}

  create(data: Partial<FireExtinguisher>): FireExtinguisher {
    return this.repo.create(data);
  }

  save(extinguisher: FireExtinguisher): Promise<FireExtinguisher> {
    return this.repo.save(extinguisher);
  }

  saveMany(extinguishers: FireExtinguisher[]): Promise<FireExtinguisher[]> {
    return this.repo.save(extinguishers);
  }

  findById(id: string): Promise<FireExtinguisher | null> {
    return this.repo.findOne({ where: { id } });
  }

  findAll(): Promise<FireExtinguisher[]> {
    return this.repo.find();
  }

  countAll(): Promise<number> {
    return this.repo.count();
  }

  // Units registered on or after `since` (stock KPI).
  countCreatedSince(since: Date): Promise<number> {
    return this.repo
      .createQueryBuilder('e')
      .where('e.createdAt >= :since', { since })
      .getCount();
  }

  // Dynamic query builder for list and report filters.
  findPaginated(
    page: number,
    limit: number,
    filters: ExtinguisherFilterOptions = {},
  ): Promise<[FireExtinguisher[], number]> {
    const qb = this.repo.createQueryBuilder('e').orderBy('e.expiryDate', 'ASC');

    if (filters.status) {
      qb.andWhere('e.status = :status', { status: filters.status });
    }
    if (filters.type) {
      qb.andWhere('e.type = :type', { type: filters.type });
    }
    if (filters.unassigned) {
      qb.andWhere('e.assignedUserId IS NULL');
    } else if (filters.assignedUserId) {
      qb.andWhere('e.assignedUserId = :assignedUserId', {
        assignedUserId: filters.assignedUserId,
      });
    }
    if (filters.expiryFrom) {
      qb.andWhere('e.expiryDate >= :expiryFrom', { expiryFrom: filters.expiryFrom });
    }
    if (filters.expiryTo) {
      qb.andWhere('e.expiryDate <= :expiryTo', { expiryTo: filters.expiryTo });
    }
    if (filters.search?.trim()) {
      qb.andWhere(
        '(e.serialNumber ILIKE :search OR e.location ILIKE :search)',
        { search: `%${filters.search.trim()}%` },
      );
    }

    return qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
  }

  remove(extinguisher: FireExtinguisher): Promise<FireExtinguisher> {
    return this.repo.remove(extinguisher);
  }
}
