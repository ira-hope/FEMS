// Gateway info and health endpoints.
import { Controller, Get } from '@nestjs/common';

@Controller()
export class GatewayController {
  // API root metadata and route hints.
  @Get('api')
  root() {
    return {
      name: 'FEMS — Fire Extinguisher Management System',
      version: '2.0',
      gateway: true,
      health: '/api/health',
      docs: '/api/docs',
      services: {
        auth: 'http://localhost:3001/api/docs',
        extinguisher: 'http://localhost:3003/api/docs',
        report: 'http://localhost:3007/api/docs',
      },
      routes: [
        'POST /api/auth/register',
        'POST /api/auth/login',
        'GET  /api/users/me',
        'GET  /api/extinguishers',
        'POST /api/inspections',
        'POST /api/maintenance',
        'GET  /api/reports/dashboard-summary',
      ],
    };
  }

  // Liveness check for the gateway.
  @Get('api/health')
  health() {
    return {
      status: 'ok',
      gateway: true,
      services: ['auth', 'extinguisher', 'report'],
    };
  }
}
