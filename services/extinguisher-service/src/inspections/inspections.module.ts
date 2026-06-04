// Inspections feature module.
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExtinguishersModule } from '../extinguishers/extinguishers.module';
import { Inspection } from './entities/inspection.entity';
import { InspectionsController } from './inspections.controller';
import { InspectionsInternalController } from './inspections-internal.controller';
import { InspectionsService } from './inspections.service';

@Module({
  // Inspection rows reference extinguishers by id.
  imports: [TypeOrmModule.forFeature([Inspection]), ExtinguishersModule],
  controllers: [InspectionsController, InspectionsInternalController],
  providers: [InspectionsService],
  exports: [InspectionsService], // statusSummary for internal reports
})
export class InspectionsModule {}
