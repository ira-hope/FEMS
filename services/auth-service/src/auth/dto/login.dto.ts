// DTO for POST /auth/login.
import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '@fems/shared';
import { IsEmail, IsEnum, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'jane@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({
    enum: UserRole,
    example: UserRole.USER,
    description: 'Role you are signing in as (must match your account)',
  })
  @IsEnum(UserRole)
  role: UserRole;
}
