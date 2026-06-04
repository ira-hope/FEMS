// API gateway entry — proxy, CORS, Swagger UI, and startup.
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { createProxyMiddleware, fixRequestBody } from 'http-proxy-middleware';
import helmet from 'helmet';
import { NextFunction, Request, Response } from 'express';
import * as swaggerUi from 'swagger-ui-express';
import { AppModule } from './app.module';
import { loadMergedOpenApi } from './swagger/swagger-loader';

// Paths handled locally instead of proxied.
function shouldSkipProxy(path: string): boolean {
  return (
    path === '/api' ||
    path === '/api/health' ||
    path === '/api/docs' ||
    path === '/api/docs-json' ||
    path.startsWith('/api/docs/') ||
    !path.startsWith('/api/')
  );
}

// Bootstrap Nest app, middleware, proxy, and listen.
async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });
  const config = app.get(ConfigService);
  const logger = new Logger('FEMS API Gateway');

  // Security and CORS for browser clients.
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

  // Merged OpenAPI and Swagger UI on /api/docs.
  const merged = await loadMergedOpenApi(config, logger);
  const expressApp = app.getHttpAdapter().getInstance();

  expressApp.use(
    '/api/docs',
    swaggerUi.serve,
    swaggerUi.setup(merged, {
      customSiteTitle: 'FEMS API Docs',
      swaggerOptions: {
        persistAuthorization: true,
        docExpansion: 'list',
        filter: true,
        showRequestDuration: true,
        url: '/api/docs-json',
      },
    }),
  );

  const authUrl = config.get('AUTH_SERVICE_URL', 'http://localhost:3001');
  const extinguisherUrl = config.get(
    'EXTINGUISHER_SERVICE_URL',
    'http://localhost:3003',
  );
  const reportUrl = config.get('REPORT_SERVICE_URL', 'http://localhost:3007');

  // Map URL prefixes to downstream service base URLs.
  const routeMap: { prefix: string; target: string }[] = [
    { prefix: '/api/auth', target: authUrl },
    { prefix: '/api/users', target: authUrl },
    { prefix: '/api/extinguishers', target: extinguisherUrl },
    { prefix: '/api/inspections', target: extinguisherUrl },
    { prefix: '/api/maintenance', target: extinguisherUrl },
    { prefix: '/api/reports', target: reportUrl },
  ];

  const resolveTarget = (req: Request): string => {
    const url = req.originalUrl ?? req.url ?? '';
    for (const route of routeMap) {
      if (url.startsWith(route.prefix)) {
        return route.target;
      }
    }
    return authUrl;
  };

  // Single proxy instance with dynamic router per request.
  const proxy = createProxyMiddleware({
    target: authUrl,
    changeOrigin: true,
    router: (req) => resolveTarget(req as Request),
    on: {
      proxyReq: (proxyReq, req) => {
        fixRequestBody(proxyReq, req);
        const auth = (req as Request).headers.authorization;
        if (auth) {
          proxyReq.setHeader('Authorization', auth);
        }
        const serviceKey = (req as Request).headers['x-service-key'];
        if (serviceKey) {
          proxyReq.setHeader('X-Service-Key', serviceKey as string);
        }
      },
      error: (err, req, res) => {
        const path = (req as Request).originalUrl ?? req.url ?? '';
        const target = resolveTarget(req as Request);
        const code = (err as NodeJS.ErrnoException).code;
        const detail = err.message || code || 'connection failed';
        logger.error(`Proxy error ${path} → ${target}: ${detail}`);
        if (res && 'writeHead' in res && !(res as Response).headersSent) {
          const isAuthRoute =
            path.startsWith('/api/auth') || path.startsWith('/api/users');
          (res as Response).status(502).json({
            success: false,
            statusCode: 502,
            message: isAuthRoute
              ? 'Authentication service is temporarily unavailable. Please try again shortly.'
              : 'A required service is temporarily unavailable. Please try again shortly.',
          });
        }
      },
    },
  });

  expressApp.use((req: Request, res: Response, next: NextFunction) => {
    if (shouldSkipProxy(req.path)) {
      return next();
    }
    return proxy(req, res, next);
  });

  await app.init();

  for (const route of routeMap) {
    logger.log(`Proxy ${route.prefix} → ${route.target}`);
  }

  const pathCount = Object.keys(merged.paths ?? {}).length;
  const port = config.get<number>('PORT', 3000);
  await app.listen(port);
  logger.log(`FEMS API Gateway running on http://localhost:${port}`);
  logger.log(`Swagger UI:  http://localhost:${port}/api/docs (${pathCount} endpoints)`);
  logger.log(`OpenAPI JSON: http://localhost:${port}/api/docs-json`);
  logger.log(`Health: http://localhost:${port}/api/health`);
}

bootstrap();
