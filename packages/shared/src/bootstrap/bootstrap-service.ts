// NestJS microservice bootstrap: security, pipes, Swagger, listen.

import { INestApplication, Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AllExceptionsFilter } from '../filters/http-exception.filter';
import { LoggingInterceptor } from '../interceptors/logging.interceptor';

// Options passed into bootstrapService.
export interface BootstrapServiceOptions {
  appModule: unknown;
  serviceName: string;
  defaultPort: number;
}

// Create app, wire middleware, docs, and start listening.
export async function bootstrapService(
  options: BootstrapServiceOptions,
): Promise<INestApplication> {
  const app = await NestFactory.create(options.appModule as never);
  const config = app.get(ConfigService);
  const logger = new Logger(options.serviceName);

  // Security and CORS
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    }),
  );
  app.enableCors({
    origin: config.get('CORS_ORIGIN', 'http://localhost:5173'),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Service-Key'],
  });

  // Global API prefix, validation, logging, errors
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new LoggingInterceptor());

  // OpenAPI / Swagger UI
  const swaggerConfig = new DocumentBuilder()
    .setTitle(`${options.serviceName} API`)
    .setDescription(
      'Fire Extinguisher Management System (FEMS). Use POST /api/auth/login to get a JWT, then click Authorize.',
    )
    .setVersion('1.0')
    .addServer(`http://localhost:${options.defaultPort}`, options.serviceName)
    .addTag('auth', 'Registration, login, email verification, password reset')
    .addTag('users', 'User profiles and admin user management')
    .addTag('extinguishers', 'Fire extinguisher inventory and user assignments')
    .addTag('inspections', 'Inspection scheduling and completion')
    .addTag('maintenance', 'Inspector maintenance logs')
    .addTag('reports', 'Dashboard summaries and exportable reports')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'JWT from auth-service login',
      },
      'JWT',
    )
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    customSiteTitle: `${options.serviceName} — Swagger`,
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'list',
      filter: true,
    },
    jsonDocumentUrl: 'api/docs-json',
  });

  app.enableShutdownHooks();

  const port = config.get<number>('PORT', options.defaultPort);

  // Bind port; exit with hint if already in use
  try {
    await app.listen(port);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'EADDRINUSE') {
      logger.error(
        `Port ${port} is already in use. Stop the other process, then retry:\n` +
          `  npm run stop:services\n` +
          `Or free only this port:\n` +
          `  node scripts/free-ports.mjs ${port}`,
      );
      process.exit(1);
    }
    throw err;
  }

  logger.log(`${options.serviceName} running on http://localhost:${port}/api`);
  return app;
}
