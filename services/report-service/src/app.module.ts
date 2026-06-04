// Root report module — reports and HTTP client.
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { PassportModule } from '@nestjs/passport';
import { JwtPayloadStrategy } from '@fems/shared';
import { ExtinguisherClient } from './clients/extinguisher.client';
import { ExportService } from './reports/export.service';
import { ReportsController } from './reports/reports.controller';
import { ReportsService } from './reports/reports.service';

@Module({
  // Stateless service — data fetched from extinguisher internal API.
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    HttpModule.register({ timeout: 15000 }), // calls to extinguisher internal API
    PassportModule.register({ defaultStrategy: 'jwt' }),
  ],
  controllers: [ReportsController],
  providers: [ReportsService, ExportService, ExtinguisherClient, JwtPayloadStrategy], // JWT for /reports/*
})
export class AppModule {}
