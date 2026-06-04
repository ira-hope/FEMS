// Internal service-to-service auth via X-Service-Key header.

import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

// Validates X-Service-Key against SERVICE_INTERNAL_KEY.
@Injectable()
export class ServiceAuthGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  // Compare header key to configured internal secret.
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const key = request.headers['x-service-key'];
    const expected = this.config.get<string>('SERVICE_INTERNAL_KEY');
    if (!expected || key !== expected) {
      throw new UnauthorizedException('Invalid service key');
    }
    return true;
  }
}
