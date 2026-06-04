// User persistence — create, lookup, profile, passwords.
import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { paginate, PaginatedResult, UserRole } from '@fems/shared';
import { Repository } from 'typeorm';
import { RegisterDto } from '../auth/dto/register.dto';
import { User } from '../entities/user.entity';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

const BCRYPT_ROUNDS = 12;
const VERIFICATION_TTL_HOURS = 24;
const RESET_TTL_HOURS = 1;

export type SanitizedUser = {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  role: UserRole;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
};

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
  ) {}

  createVerificationToken(): { token: string; expires: Date } {
    const token = randomBytes(32).toString('hex');
    const expires = new Date();
    expires.setHours(expires.getHours() + VERIFICATION_TTL_HOURS);
    return { token, expires };
  }

  createPasswordResetToken(): { token: string; expires: Date } {
    const token = randomBytes(32).toString('hex');
    const expires = new Date();
    expires.setHours(expires.getHours() + RESET_TTL_HOURS);
    return { token, expires };
  }

  async createRegisteredUser(dto: RegisterDto): Promise<{
    user: SanitizedUser;
    verificationToken: string;
  }> {
    const existing = await this.usersRepo.findOne({
      where: { email: dto.email.toLowerCase() },
    });
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const { token, expires } = this.createVerificationToken();
    const hashed = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const firstName = dto.firstName.trim();
    const lastName = dto.lastName.trim();
    const user = this.usersRepo.create({
      firstName,
      lastName,
      fullNameLegacy: `${firstName} ${lastName}`,
      email: dto.email.toLowerCase(),
      password: hashed,
      role: dto.role === UserRole.INSPECTOR ? UserRole.INSPECTOR : UserRole.USER,
      emailVerified: false,
      accountSetupRequired: false,
      emailVerificationToken: token,
      emailVerificationExpires: expires,
    });
    const saved = await this.usersRepo.save(user);
    return { user: this.sanitize(saved), verificationToken: token };
  }

  async createInvitedUser(
    firstName: string,
    lastName: string,
    email: string,
    role: UserRole = UserRole.USER,
  ): Promise<{ user: SanitizedUser; verificationToken: string }> {
    const normalized = email.toLowerCase();
    const existing = await this.usersRepo.findOne({ where: { email: normalized } });
    if (existing) {
      throw new ConflictException('A login account already exists for this email');
    }

    const { token, expires } = this.createVerificationToken();
    const placeholder = await bcrypt.hash(randomBytes(32).toString('hex'), BCRYPT_ROUNDS);
    const fn = firstName.trim();
    const ln = lastName.trim();
    const user = this.usersRepo.create({
      firstName: fn,
      lastName: ln,
      fullNameLegacy: `${fn} ${ln}`,
      email: normalized,
      password: placeholder,
      role,
      emailVerified: false,
      accountSetupRequired: true,
      emailVerificationToken: token,
      emailVerificationExpires: expires,
    });
    const saved = await this.usersRepo.save(user);
    return { user: this.sanitize(saved), verificationToken: token };
  }

  async completeAccountSetup(user: User, password: string): Promise<SanitizedUser> {
    user.password = await bcrypt.hash(password, BCRYPT_ROUNDS);
    user.emailVerified = true;
    user.accountSetupRequired = false;
    user.emailVerificationToken = null;
    user.emailVerificationExpires = null;
    const saved = await this.usersRepo.save(user);
    return this.sanitize(saved);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepo.findOne({
      where: { email: email.toLowerCase() },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        fullNameLegacy: true,
        email: true,
        password: true,
        role: true,
        emailVerified: true,
        accountSetupRequired: true,
        emailVerificationToken: true,
        emailVerificationExpires: true,
        passwordResetToken: true,
        passwordResetExpires: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async findByVerificationToken(token: string): Promise<User | null> {
    return this.usersRepo.findOne({ where: { emailVerificationToken: token } });
  }

  async findByPasswordResetToken(token: string): Promise<User | null> {
    return this.usersRepo.findOne({ where: { passwordResetToken: token } });
  }

  async markEmailVerified(user: User): Promise<SanitizedUser> {
    user.emailVerified = true;
    user.emailVerificationToken = null;
    user.emailVerificationExpires = null;
    const saved = await this.usersRepo.save(user);
    return this.sanitize(saved);
  }

  async setVerificationToken(user: User): Promise<string> {
    const { token, expires } = this.createVerificationToken();
    user.emailVerificationToken = token;
    user.emailVerificationExpires = expires;
    await this.usersRepo.save(user);
    return token;
  }

  async setPasswordResetToken(user: User): Promise<string> {
    const { token, expires } = this.createPasswordResetToken();
    user.passwordResetToken = token;
    user.passwordResetExpires = expires;
    await this.usersRepo.save(user);
    return token;
  }

  async resetPassword(user: User, newPassword: string): Promise<SanitizedUser> {
    user.password = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    const saved = await this.usersRepo.save(user);
    return this.sanitize(saved);
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<SanitizedUser> {
    const user = await this.findByEmail(
      (await this.findById(userId))?.email ?? '',
    );
    if (!user) throw new NotFoundException('User not found');

    const valid = await bcrypt.compare(dto.currentPassword, user.password);
    if (!valid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    user.password = await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS);
    const saved = await this.usersRepo.save(user);
    return this.sanitize(saved);
  }

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<SanitizedUser> {
    const user = await this.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    if (dto.email && dto.email.toLowerCase() !== user.email) {
      const taken = await this.usersRepo.findOne({
        where: { email: dto.email.toLowerCase() },
      });
      if (taken) throw new ConflictException('Email already in use');
      user.email = dto.email.toLowerCase();
      user.emailVerified = false;
      const { token, expires } = this.createVerificationToken();
      user.emailVerificationToken = token;
      user.emailVerificationExpires = expires;
    }

    if (dto.firstName) user.firstName = dto.firstName.trim();
    if (dto.lastName) user.lastName = dto.lastName.trim();
    user.fullNameLegacy = user.fullName;

    const saved = await this.usersRepo.save(user);
    return this.sanitize(saved);
  }

  async updateRole(userId: string, role: UserRole): Promise<SanitizedUser> {
    const user = await this.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    user.role = role;
    const saved = await this.usersRepo.save(user);
    return this.sanitize(saved);
  }

  async findById(id: string): Promise<User | null> {
    return this.usersRepo.findOne({ where: { id } });
  }

  async findAll(page: number, limit: number): Promise<PaginatedResult<SanitizedUser>> {
    const [users, total] = await this.usersRepo.findAndCount({
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });
    return paginate(users.map((u) => this.sanitize(u)), total, page, limit);
  }

  /** Verified inspectors available when scheduling an inspection. */
  async findInspectors(): Promise<SanitizedUser[]> {
    const inspectors = await this.usersRepo.find({
      where: { role: UserRole.INSPECTOR, emailVerified: true },
      order: { firstName: 'ASC', lastName: 'ASC' },
    });
    return inspectors.map((u) => this.sanitize(u));
  }

  async getProfile(id: string) {
    const user = await this.findById(id);
    if (!user) throw new NotFoundException('User not found');
    return this.sanitize(user);
  }

  async removeById(id: string): Promise<void> {
    const user = await this.findById(id);
    if (!user) return;
    await this.usersRepo.remove(user);
  }

  sanitize(user: User): SanitizedUser {
    const firstName = user.firstName ?? '';
    const lastName = user.lastName ?? '';
    const fullName =
      firstName || lastName
        ? `${firstName} ${lastName}`.trim()
        : (user.fullNameLegacy ?? '').trim();

    return {
      id: user.id,
      firstName: firstName || fullName.split(' ')[0] || '',
      lastName: lastName || fullName.split(' ').slice(1).join(' ') || '',
      fullName,
      email: user.email,
      role: user.role,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
