// Auth logic — registration, tokens, email flows.
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { JwtPayload, UserRole } from '@fems/shared';
import { createHash, randomBytes } from 'crypto';
import { Repository } from 'typeorm';
import { EmailService } from '../mail/email.service';
import { AuditService } from '../audit/audit.service';
import { RefreshToken } from '../entities/refresh-token.entity';
import { User } from '../entities/user.entity';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { CompleteAccountDto, InviteUserDto } from './dto/complete-account.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly emailService: EmailService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly auditService: AuditService,
    @InjectRepository(RefreshToken)
    private readonly refreshRepo: Repository<RefreshToken>,
  ) {}

  // Self-service signup with verification email.
  async register(dto: RegisterDto) {
    const { user, verificationToken } = await this.usersService.createRegisteredUser(dto);

    let verificationPreviewUrl: string | undefined;
    try {
      verificationPreviewUrl = await this.sendVerificationEmail(
        user.email,
        user.fullName,
        verificationToken,
      );
    } catch (err) {
      await this.usersService.removeById(user.id);
      const reason = err instanceof Error ? err.message : String(err);
      this.logger.warn(
        `Verification email failed for ${user.email}: ${reason}`,
        err instanceof Error ? err.stack : undefined,
      );
      throw new BadRequestException(
        'We could not send a verification email. Please try again in a few minutes.',
      );
    }

    await this.auditService.log({
      userId: user.id,
      action: 'REGISTER',
      entity: 'user',
      entityId: user.id,
    });

    const includeDevPreview =
      verificationPreviewUrl && !this.emailService.deliversToRealInbox();

    return {
      user,
      message: 'Account created. Check your email for a verification link, then sign in.',
      ...(includeDevPreview ? { verificationPreviewUrl } : {}),
    };
  }

  // Confirm email from link token.
  async verifyEmail(token: string) {
    if (!token?.trim()) {
      throw new BadRequestException('Verification token is required');
    }

    const user = await this.usersService.findByVerificationToken(token.trim());
    if (!user) {
      throw new BadRequestException('Invalid or expired verification link');
    }

    if (user.emailVerified) {
      return { message: 'Email is already verified. You can sign in.', email: user.email };
    }

    if (
      user.emailVerificationExpires &&
      user.emailVerificationExpires.getTime() < Date.now()
    ) {
      throw new BadRequestException(
        'Verification link has expired. Request a new one from the login page.',
      );
    }

    if (user.accountSetupRequired) {
      throw new BadRequestException(
        'Use the invitation link in your email to verify your address and create your password.',
      );
    }

    await this.usersService.markEmailVerified(user);

    return {
      message: 'Email verified successfully. You can now sign in.',
      email: user.email,
    };
  }

  // Admin invite — setup email, rollback on send failure.
  async inviteUserByAdmin(dto: InviteUserDto) {
    const { user, verificationToken } = await this.usersService.createInvitedUser(
      dto.firstName,
      dto.lastName,
      dto.email,
      dto.role ?? UserRole.USER,
    );

    try {
      const previewUrl = await this.sendAccountSetupEmail(
        user.email,
        user.fullName,
        verificationToken,
      );
      const isDev = this.config.get<string>('NODE_ENV', 'development') === 'development';
      return {
        message:
          'Invitation sent. The user must open the email link to verify their address and set a password.',
        ...(isDev && previewUrl ? { verificationPreviewUrl: previewUrl } : {}),
      };
    } catch (err) {
      await this.usersService.removeById(user.id);
      this.logger.warn(
        `Invitation email failed for ${user.email}`,
        err instanceof Error ? err.stack : err,
      );
      throw new BadRequestException(
        'We could not send the invitation email. Please try again in a few minutes.',
      );
    }
  }

  async completeAccount(dto: CompleteAccountDto) {
    const user = await this.usersService.findByVerificationToken(dto.token.trim());
    if (!user) {
      throw new BadRequestException('Invalid or expired invitation link');
    }

    if (
      user.emailVerificationExpires &&
      user.emailVerificationExpires.getTime() < Date.now()
    ) {
      throw new BadRequestException(
        'Invitation link has expired. Ask your administrator to resend the invitation.',
      );
    }

    await this.usersService.completeAccountSetup(user, dto.password);

    return {
      message: 'Your account is ready. You can now sign in.',
      email: user.email,
    };
  }

  async resendVerification(email: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      return {
        message: 'If an account exists for that email, a new verification link has been sent.',
      };
    }

    if (user.emailVerified) {
      return { message: 'This email is already verified. You can sign in.' };
    }

    const token = await this.usersService.setVerificationToken(user);
    if (user.accountSetupRequired) {
      await this.sendAccountSetupEmail(user.email, user.fullName, token);
    } else {
      await this.sendVerificationEmail(user.email, user.fullName, token);
    }

    return {
      message: 'If an account exists for that email, a new verification link has been sent.',
    };
  }

  async forgotPassword(email: string) {
    const user = await this.usersService.findByEmail(email);
    const generic = {
      message: 'If an account exists for that email, a password reset link has been sent.',
    };
    if (!user || !user.emailVerified) {
      return generic;
    }

    const token = await this.usersService.setPasswordResetToken(user);
    let previewUrl: string | undefined;
    try {
      previewUrl = await this.sendPasswordResetEmail(user.email, user.fullName, token);
    } catch (err) {
      this.logger.warn(
        `Password reset email failed for ${email}`,
        err instanceof Error ? err.stack : err,
      );
      throw new BadRequestException(
        'We could not send a password reset email. Please try again in a few minutes.',
      );
    }

    const isDev = this.config.get<string>('NODE_ENV', 'development') === 'development';
    return {
      ...generic,
      ...(isDev && previewUrl ? { resetPreviewUrl: previewUrl } : {}),
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.usersService.findByPasswordResetToken(dto.token.trim());
    if (!user) {
      throw new BadRequestException('Invalid or expired reset link');
    }

    if (user.passwordResetExpires && user.passwordResetExpires.getTime() < Date.now()) {
      throw new BadRequestException('Reset link has expired. Request a new one.');
    }

    await this.usersService.resetPassword(user, dto.password);
    return { message: 'Password updated. You can now sign in.' };
  }

  // Credentials check, role match, issue JWT pair.
  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const valid = await bcrypt.compare(dto.password, user.password);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.emailVerified) {
      throw new ForbiddenException(
        'Please verify your email before signing in. Check your inbox or resend the verification email.',
      );
    }

    if (user.role !== dto.role) {
      throw new ForbiddenException(
        `This account is registered as ${this.roleLabel(user.role)}, not ${this.roleLabel(dto.role)}. Choose the correct role and try again.`,
      );
    }

    const sanitized = this.usersService.sanitize(user);
    const tokens = await this.issueTokenPair(sanitized);
    await this.auditService.log({
      userId: user.id,
      action: 'LOGIN',
      entity: 'user',
      entityId: user.id,
    });
    return { user: sanitized, ...tokens };
  }

  // Rotate refresh token and issue new access token.
  async refresh(refreshToken: string) {
    const tokenHash = this.hashRefreshToken(refreshToken);
    const stored = await this.refreshRepo.findOne({
      where: { tokenHash },
      relations: ['user'],
    });

    if (!stored || stored.revokedAt || stored.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    stored.revokedAt = new Date();
    await this.refreshRepo.save(stored);

    const user = await this.usersService.findById(stored.userId);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    if (!user.emailVerified) {
      throw new ForbiddenException('Email not verified');
    }

    const sanitized = this.usersService.sanitize(user);
    const tokens = await this.issueTokenPair(sanitized);
    await this.auditService.log({
      userId: user.id,
      action: 'REFRESH',
      entity: 'refresh_token',
      entityId: stored.id,
    });
    return { user: sanitized, ...tokens };
  }

  async logout(refreshToken: string, userId?: string) {
    const tokenHash = this.hashRefreshToken(refreshToken);
    const stored = await this.refreshRepo.findOne({ where: { tokenHash } });

    if (stored && !stored.revokedAt) {
      stored.revokedAt = new Date();
      await this.refreshRepo.save(stored);
      await this.auditService.log({
        userId: stored.userId,
        action: 'LOGOUT',
        entity: 'refresh_token',
        entityId: stored.id,
      });
    } else if (userId) {
      await this.auditService.log({
        userId,
        action: 'LOGOUT',
        entity: 'user',
        entityId: userId,
      });
    }

    return { success: true };
  }

  private frontendUrl(): string {
    return this.config.get<string>('FRONTEND_URL', 'http://localhost:5173').replace(/\/$/, '');
  }

  /**
   * When SMTP is configured, only real inbox delivery is accepted.
   * Without SMTP, development may use a preview link (Ethereal / logged link).
   */
  private ensureDeliveredToInbox(result: {
    delivered: boolean;
    mock: boolean;
    previewUrl?: string;
  }): void {
    if (result.delivered && !result.mock) {
      return;
    }

    const smtpRequired =
      this.config.get<string>('EMAIL_MODE', 'auto').toLowerCase() === 'smtp' &&
      this.emailService.isSmtpConfigured();

    if (smtpRequired) {
      throw new Error('EMAIL_DELIVERY_UNAVAILABLE');
    }

    const isProduction = this.config.get<string>('NODE_ENV', 'development') === 'production';
    if (!isProduction && result.previewUrl) {
      return;
    }

    throw new Error('EMAIL_DELIVERY_UNAVAILABLE');
  }

  private async sendAccountSetupEmail(
    email: string,
    fullName: string,
    token: string,
  ): Promise<string | undefined> {
    const link = `${this.frontendUrl()}/complete-account?token=${token}`;
    const result = await this.emailService.send({
      to: email,
      subject: 'Activate your FEMS account',
      text: `Hello ${fullName},\n\nOpen this link to activate your account:\n${link}\n\nThis link expires in 24 hours.`,
      html: this.verificationEmailHtml(fullName, link, 'Activate account'),
    });
    this.ensureDeliveredToInbox(result);
    return result.previewUrl;
  }

  private async sendVerificationEmail(
    email: string,
    fullName: string,
    token: string,
  ): Promise<string | undefined> {
    const link = `${this.frontendUrl()}/verify-email?token=${token}`;
    const result = await this.emailService.send({
      to: email,
      subject: 'Verify your FEMS account',
      text: `Hello ${fullName},\n\nVerify your email address to sign in to FEMS:\n${link}\n\nThis link expires in 24 hours. If you did not create an account, you can ignore this email.`,
      html: this.verificationEmailHtml(fullName, link, 'Verify email address'),
    });
    this.ensureDeliveredToInbox(result);
    return result.previewUrl;
  }

  private async sendPasswordResetEmail(
    email: string,
    fullName: string,
    token: string,
  ): Promise<string | undefined> {
    const link = `${this.frontendUrl()}/reset-password?token=${token}`;
    const result = await this.emailService.send({
      to: email,
      subject: 'Reset your FEMS password',
      text: `Hello ${fullName},\n\nReset your password:\n${link}\n\nThis link expires in 1 hour.`,
      html: this.verificationEmailHtml(fullName, link, 'Reset password'),
    });
    this.ensureDeliveredToInbox(result);
    return result.previewUrl;
  }

  private verificationEmailHtml(fullName: string, link: string, actionLabel: string): string {
    return `<!DOCTYPE html>
<html>
<body style="font-family: system-ui, sans-serif; line-height: 1.5; color: #1c1917;">
  <p>Hello ${fullName},</p>
  <p>Please use the button below to continue. This link expires soon.</p>
  <p><a href="${link}" style="display: inline-block; padding: 12px 20px; background: #c2410c; color: #fff; text-decoration: none; border-radius: 6px; font-weight: 600;">${actionLabel}</a></p>
  <p style="font-size: 14px; color: #57534e;">Or copy this link into your browser:<br><a href="${link}">${link}</a></p>
</body>
</html>`;
  }

  // Build access JWT and persisted refresh token.
  private async issueTokenPair(user: { id: string; email: string; role: UserRole }) {
    const accessToken = await this.signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
    const refreshToken = await this.createRefreshToken(user.id);
    return { accessToken, refreshToken };
  }

  private signAccessToken(payload: JwtPayload) {
    return this.jwtService.signAsync(payload);
  }

  private async createRefreshToken(userId: string): Promise<string> {
    const raw = randomBytes(48).toString('base64url');
    const tokenHash = this.hashRefreshToken(raw);
    const days = this.config.get<number>('REFRESH_TOKEN_EXPIRES_DAYS', 7);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + days);

    const entity = this.refreshRepo.create({
      userId,
      tokenHash,
      expiresAt,
      revokedAt: null,
    });
    await this.refreshRepo.save(entity);
    return raw;
  }

  private hashRefreshToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private roleLabel(role: UserRole): string {
    if (role === UserRole.ADMIN) return 'Administrator';
    if (role === UserRole.INSPECTOR) return 'Inspector';
    return 'User';
  }
}
