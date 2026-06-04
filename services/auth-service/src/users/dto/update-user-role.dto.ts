// DTO for PATCH /users/:id/role (admin).
import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '@fems/shared';
import { IsEnum } from 'class-validator';

export class UpdateUserRoleDto {
  @ApiProperty({ enum: UserRole })
  @IsEnum(UserRole)
  role: UserRole;
}
