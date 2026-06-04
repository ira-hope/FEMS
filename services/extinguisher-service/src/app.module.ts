// Root extinguisher module — DB, JWT, feature modules.
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createTypeOrmConfig, JwtPayloadStrategy } from '@fems/shared';
import { ExtinguishersModule } from './extinguishers/extinguishers.module';
import { FireExtinguisher } from './extinguishers/entities/fire-extinguisher.entity';
import { Inspection } from './inspections/entities/inspection.entity';
import { InspectionsModule } from './inspections/inspections.module';
import { MaintenanceLog } from './maintenance/entities/maintenance-log.entity';
import { MaintenanceModule } from './maintenance/maintenance.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(), // nightly extinguisher status cron
    PassportModule.register({ defaultStrategy: 'jwt' }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        createTypeOrmConfig(config, [FireExtinguisher, Inspection, MaintenanceLog]),
    }),
    ExtinguishersModule, // inventory + cron
    InspectionsModule,
    MaintenanceModule,
  ],
  controllers: [HealthController],
  providers: [JwtPayloadStrategy], // validates Bearer tokens on protected routes
})
export class AppModule {}
