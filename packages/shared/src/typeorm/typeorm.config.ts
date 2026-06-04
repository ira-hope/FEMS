// Build TypeORM options from env (URL or host/port).

import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

// Factory for Nest TypeOrmModule.forRootAsync.
export function createTypeOrmConfig(
  config: ConfigService,
  entities: Function[],
): TypeOrmModuleOptions {
  const databaseUrl = config.get<string>('DATABASE_URL');
  const base: TypeOrmModuleOptions = {
    type: 'postgres',
    entities,
    synchronize: config.get('NODE_ENV') !== 'production',
    logging: config.get('NODE_ENV') === 'development',
  };
  // Prefer DATABASE_URL when set
  if (databaseUrl) {
    return { ...base, url: databaseUrl };
  }
  return {
    ...base,
    host: config.get<string>('DB_HOST', 'localhost'),
    port: config.get<number>('DB_PORT', 5432),
    username: config.get<string>('DB_USERNAME', 'postgres'),
    password: config.get<string>('DB_PASSWORD', 'password'),
    database: config.get<string>('DB_DATABASE', 'fems'),
  };
}
