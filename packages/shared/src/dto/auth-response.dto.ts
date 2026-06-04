// Swagger DTO for login/register responses (user + tokens).

import { ApiProperty } from '@nestjs/swagger';
import { UserResponseDto } from './user-response.dto';

// User profile plus access and refresh tokens.
export class AuthResponseDto {
  @ApiProperty({ type: UserResponseDto })
  user: UserResponseDto;

  @ApiProperty()
  accessToken: string;

  @ApiProperty({ description: 'Opaque refresh token; store securely client-side' })
  refreshToken: string;
}
