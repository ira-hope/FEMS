// Service-to-service auth — admin user invites.
import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ServiceAuthGuard } from '@fems/shared';
import { AuthService } from './auth.service';
import { InviteUserDto } from './dto/complete-account.dto';

@ApiTags('internal')
@Controller('internal/auth')
@UseGuards(ServiceAuthGuard)
export class AuthInternalController {
  constructor(private readonly authService: AuthService) {}

  @Post('invite-user')
  inviteUser(@Body() dto: InviteUserDto) {
    return this.authService.inviteUserByAdmin(dto);
  }
}
