// Root gateway module — config, health, and Swagger docs.
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { join } from 'path';
import { GatewayController } from './gateway.controller';
import { SwaggerDocsController } from './swagger/swagger-docs.controller';
import { SwaggerDocsService } from './swagger/swagger-docs.service';

@Module({
  // Reverse proxy wiring lives in main.ts; this module serves docs + health.
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: join(__dirname, '..', '.env'), // gateway-local env overrides
    }),
  ],
  controllers: [GatewayController, SwaggerDocsController], // local /api routes only
  providers: [SwaggerDocsService],
  exports: [SwaggerDocsService],
})
export class AppModule {}
