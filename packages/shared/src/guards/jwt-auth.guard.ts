// Require valid JWT (Passport jwt strategy).

import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

// Applies Passport 'jwt' strategy to the route.
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
