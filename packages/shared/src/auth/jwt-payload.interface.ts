// Shape of JWT claims after verification.

import { UserRole } from '../enums/role.enum';

// Claims attached to request.user after JWT auth.
export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
}
