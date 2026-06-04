// Maintenance feature module.
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExtinguishersModule } from '../extinguishers/extinguishers.module';
import { MaintenanceLog } from './entities/maintenance-log.entity';
import { MaintenanceController } from './maintenance.controller';
import { MaintenanceInternalController } from './maintenance-internal.controller';
import { MaintenanceService } from './maintenance.service';

@Module({
  // Logs always reference an existing extinguisher.
  imports: [TypeOrmModule.forFeature([MaintenanceLog]), ExtinguishersModule],
  controllers: [MaintenanceController, MaintenanceInternalController],
  providers: [MaintenanceService],
  exports: [MaintenanceService], // optional reuse by other modules
})
export class MaintenanceModule {}
