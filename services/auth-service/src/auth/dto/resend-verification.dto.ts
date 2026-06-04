// DTO for POST /auth/resend-verification.
import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

export class ResendVerificationDto {
  @ApiProperty({ example: 'customer@example.com' })
  @IsEmail()
  email: string;
}
