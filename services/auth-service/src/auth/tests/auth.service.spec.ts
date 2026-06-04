// Unit tests for AuthService auth flows.
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserRole } from '@fems/shared';
import { EmailService } from '../../mail/email.service';
import { AuditService } from '../../audit/audit.service';
import { RefreshToken } from '../../entities/refresh-token.entity';
import { User } from '../../entities/user.entity';
import { UsersService } from '../../users/users.service';
import { AuthService } from '../auth.service';

jest.mock('bcrypt', () => ({
  compare: jest.fn().mockResolvedValue(true),
  hash: jest.fn().mockResolvedValue('hashed'),
}));

describe('AuthService', () => {
  let authService: AuthService;
  let usersService: jest.Mocked<UsersService>;
  let jwtService: jest.Mocked<JwtService>;
  let refreshRepo: jest.Mocked<Repository<RefreshToken>>;

  const mockUser = {
    id: 'user-1',
    firstName: 'Test',
    lastName: 'User',
    fullNameLegacy: 'Test User',
    email: 'test@example.com',
    password: 'hashed',
    role: UserRole.USER,
    emailVerified: true,
    accountSetupRequired: false,
    emailVerificationToken: null,
    emailVerificationExpires: null,
    passwordResetToken: null,
    passwordResetExpires: null,
    refreshTokens: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  } as unknown as User;

  beforeEach(async () => {
    usersService = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      createRegisteredUser: jest.fn(),
      removeById: jest.fn(),
      sanitize: jest.fn((u) => ({
        id: u.id,
        firstName: u.firstName,
        lastName: u.lastName,
        fullName: `${u.firstName} ${u.lastName}`,
        email: u.email,
        role: u.role,
        emailVerified: u.emailVerified,
        createdAt: u.createdAt,
        updatedAt: u.updatedAt,
      })),
    } as unknown as jest.Mocked<UsersService>;

    jwtService = {
      signAsync: jest.fn().mockResolvedValue('access-token'),
    } as unknown as jest.Mocked<JwtService>;

    refreshRepo = {
      create: jest.fn((data) => data),
      save: jest.fn((data) => Promise.resolve({ id: 'rt-1', ...data })),
      findOne: jest.fn(),
    } as unknown as jest.Mocked<Repository<RefreshToken>>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, def?: unknown) => {
              if (key === 'FRONTEND_URL') return 'http://localhost:5173';
              if (key === 'REFRESH_TOKEN_EXPIRES_DAYS') return 7;
              if (key === 'NODE_ENV') return 'test';
              return def;
            }),
          },
        },
        {
          provide: AuditService,
          useValue: { log: jest.fn().mockResolvedValue(undefined) },
        },
        { provide: getRepositoryToken(RefreshToken), useValue: refreshRepo },
        {
          provide: EmailService,
          useValue: {
            send: jest.fn().mockResolvedValue({ delivered: true, mock: false }),
          },
        },
      ],
    }).compile();

    authService = module.get(AuthService);
  });

  it('login returns tokens for valid verified credentials', async () => {
    usersService.findByEmail.mockResolvedValue(mockUser);

    const result = await authService.login({
      email: 'test@example.com',
      password: 'password',
      role: UserRole.USER,
    });

    expect(result.accessToken).toBe('access-token');
    expect(result.user.email).toBe('test@example.com');
  });

  it('login throws for invalid email', async () => {
    usersService.findByEmail.mockResolvedValue(null);

    await expect(
      authService.login({ email: 'bad@example.com', password: 'x', role: UserRole.USER }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('login throws when email is not verified', async () => {
    usersService.findByEmail.mockResolvedValue({
      ...mockUser,
      emailVerified: false,
    } as User);

    await expect(
      authService.login({
        email: 'test@example.com',
        password: 'password',
        role: UserRole.USER,
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('register creates user and sends verification email', async () => {
    usersService.createRegisteredUser.mockResolvedValue({
      user: usersService.sanitize({ ...mockUser, emailVerified: false } as User),
      verificationToken: 'verify-token',
    });

    const result = await authService.register({
      firstName: 'Test',
      lastName: 'User',
      email: 'test@example.com',
      password: 'SecurePass123!',
      confirmPassword: 'SecurePass123!',
      role: UserRole.USER,
    });

    expect(result.message).toContain('email');
    expect(usersService.createRegisteredUser).toHaveBeenCalled();
  });
});
