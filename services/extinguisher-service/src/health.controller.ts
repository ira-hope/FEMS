// Liveness + database connectivity for extinguisher-service.
import { Controller, Get } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

@Controller('health')
export class HealthController {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  @Get()
  async check() {
    await this.dataSource.query('SELECT 1');
    const [{ db }] = await this.dataSource.query('SELECT current_database() AS db');
    const [{ n }] = await this.dataSource.query(
      'SELECT COUNT(*)::int AS n FROM fire_extinguishers',
    );
    return {
      status: 'ok',
      service: 'extinguisher-service',
      database: db,
      fireExtinguishers: Number(n),
    };
  }
}
