// Extinguishers feature module — CRUD, cron, internal API.
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExtinguishersController } from './controllers/extinguishers.controller';
import { ExtinguishersInternalController } from './controllers/extinguishers-internal.controller';
import { FireExtinguisher } from './entities/fire-extinguisher.entity';
import { ExtinguishersRepository } from './repositories/extinguishers.repository';
import { ExtinguisherCronService } from './services/extinguisher-cron.service';
import { ExtinguishersService } from './services/extinguishers.service';

@Module({
  // Registers REST + internal controllers and nightly cron.
  imports: [TypeOrmModule.forFeature([FireExtinguisher])],
  controllers: [ExtinguishersController, ExtinguishersInternalController],
  providers: [ExtinguishersService, ExtinguisherCronService, ExtinguishersRepository],
  exports: [ExtinguishersService], // used by inspections + maintenance
})
export class ExtinguishersModule {}
