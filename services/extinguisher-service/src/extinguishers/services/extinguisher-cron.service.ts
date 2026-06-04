// Scheduled job to refresh extinguisher expiry status.
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ExtinguisherStatus } from '../entities/extinguisher-status.enum';
import { FireExtinguisher } from '../entities/fire-extinguisher.entity';
import {
  computeExtinguisherStatus,
  ExtinguishersService,
} from './extinguishers.service';

@Injectable()
export class ExtinguisherCronService {
  private readonly logger = new Logger(ExtinguisherCronService.name);

  constructor(private readonly extinguishersService: ExtinguishersService) {}

  // Nightly recompute status from expiry dates.
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async refreshStatuses(): Promise<void> {
    const extinguishers = await this.extinguishersService.findAllForCron();
    const updates: FireExtinguisher[] = [];

    for (const extinguisher of extinguishers) {
      // Manual OUT_OF_SERVICE is never overwritten by expiry logic.
      if (extinguisher.status === ExtinguisherStatus.OUT_OF_SERVICE) {
        continue;
      }
      const next = computeExtinguisherStatus(extinguisher.expiryDate);
      if (next !== extinguisher.status) {
        extinguisher.status = next;
        updates.push(extinguisher);
      }
    }

    if (updates.length) {
      await this.extinguishersService.saveMany(updates);
      this.logger.log(`Updated status for ${updates.length} extinguisher(s)`);
    }
  }
}
