import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { createPrismaMock, type PrismaMock } from '../test/prisma-mock';
import { AuthService } from './auth.service';

jest.mock('bcrypt');

describe('AuthService', () => {
  let service: AuthService;
  let prisma: PrismaMock;

  const fakeUser = {
    id: 'u1',
    email: 'admin@appleglobalcare.com',
    passwordHash: 'hashed',
    name: 'Raj K.',
    initials: 'RK',
    role: 'ADMIN' as const,
    department: null,
    active: true,
  };

  beforeEach(async () => {
    prisma = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: JwtService,
          useValue: { signAsync: jest.fn().mockResolvedValue('signed.jwt.token') },
        },
        {
          provide: ConfigService,
          useValue: { get: jest.fn((key: string) => (key.includes('Expires') ? '15m' : 'secret')) },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('register', () => {
    it('throws ConflictException if the email is already taken', async () => {
      prisma.user.findUnique.mockResolvedValue(fakeUser);

      await expect(
        service.register({
          email: fakeUser.email,
          password: 'password123',
          name: 'Raj K.',
          role: 'ADMIN',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('creates the user with a hashed password and derived initials', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-password');
      prisma.user.create.mockResolvedValue(fakeUser);
      prisma.refreshToken.create.mockResolvedValue({});

      const result = await service.register({
        email: fakeUser.email,
        password: 'password123',
        name: 'Raj K.',
        role: 'ADMIN',
      });

      expect(prisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ passwordHash: 'hashed-password', initials: 'RK' }),
        }),
      );
      expect(result).toEqual({ accessToken: 'signed.jwt.token', refreshToken: expect.any(String) });
    });
  });

  describe('login', () => {
    it('throws UnauthorizedException when the user does not exist', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(
        service.login({ email: 'nope@example.com', password: 'whatever1' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException when the account is deactivated', async () => {
      prisma.user.findUnique.mockResolvedValue({ ...fakeUser, active: false });
      await expect(service.login({ email: fakeUser.email, password: 'whatever1' })).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('throws UnauthorizedException on a wrong password', async () => {
      prisma.user.findUnique.mockResolvedValue(fakeUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);
      await expect(
        service.login({ email: fakeUser.email, password: 'wrong-password' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('issues tokens on a correct password', async () => {
      prisma.user.findUnique.mockResolvedValue(fakeUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      prisma.refreshToken.create.mockResolvedValue({});

      const result = await service.login({ email: fakeUser.email, password: 'admin@123!' });
      expect(result.accessToken).toBe('signed.jwt.token');
      expect(typeof result.refreshToken).toBe('string');
    });
  });

  describe('refresh', () => {
    it('throws UnauthorizedException for an unknown token', async () => {
      prisma.refreshToken.findUnique.mockResolvedValue(null);
      await expect(service.refresh('nope')).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException for a revoked token', async () => {
      prisma.refreshToken.findUnique.mockResolvedValue({
        id: 'rt1',
        revoked: true,
        expiresAt: new Date(Date.now() + 100000),
        user: fakeUser,
      });
      await expect(service.refresh('revoked-token')).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException for an expired token', async () => {
      prisma.refreshToken.findUnique.mockResolvedValue({
        id: 'rt1',
        revoked: false,
        expiresAt: new Date(Date.now() - 100000),
        user: fakeUser,
      });
      await expect(service.refresh('expired-token')).rejects.toThrow(UnauthorizedException);
    });

    it('rotates a valid token and issues a new pair', async () => {
      prisma.refreshToken.findUnique.mockResolvedValue({
        id: 'rt1',
        revoked: false,
        expiresAt: new Date(Date.now() + 100000),
        user: fakeUser,
      });
      prisma.refreshToken.update.mockResolvedValue({});
      prisma.refreshToken.create.mockResolvedValue({});

      const result = await service.refresh('valid-token');
      expect(prisma.refreshToken.update).toHaveBeenCalledWith({
        where: { id: 'rt1' },
        data: { revoked: true },
      });
      expect(result.accessToken).toBe('signed.jwt.token');
    });
  });

  describe('me', () => {
    it('throws UnauthorizedException when the user no longer exists', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.me('gone')).rejects.toThrow(UnauthorizedException);
    });

    it('returns the safe user projection', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: fakeUser.id,
        email: fakeUser.email,
        name: fakeUser.name,
        initials: fakeUser.initials,
        role: fakeUser.role,
        department: null,
        jobTitle: null,
        employeeId: null,
      });
      const result = await service.me(fakeUser.id);
      expect(result.email).toBe(fakeUser.email);
    });
  });
});
