import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  };

  const mockJwtService = {
    sign: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('register membuat user baru dengan passwordHash dan mengembalikan user tanpa passwordHash', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    mockPrisma.user.create.mockImplementation(
      async ({ data }: { data: { nama: string; email: string; passwordHash: string } }) => ({
        id: 'user-1',
        nama: data.nama,
        email: data.email,
        passwordHash: data.passwordHash,
        role: 'USER',
        minatWisata: null,
        createdAt: new Date('2026-01-01'),
        updatedAt: new Date('2026-01-01'),
      }),
    );

    const res = await service.register({
      nama: 'Budi Santoso',
      email: 'budi@example.com',
      password: 'password123',
    });

    expect(res).not.toHaveProperty('passwordHash');
    expect(res.id).toBe('user-1');
    expect(res.email).toBe('budi@example.com');
    const createCall = mockPrisma.user.create.mock.calls[0][0] as {
      data: { passwordHash: string };
    };
    expect(createCall.data.passwordHash).not.toBe('password123');
    expect(await bcrypt.compare('password123', createCall.data.passwordHash)).toBe(true);
  });

  it('register melempar ConflictException jika email sudah terdaftar', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'budi@example.com',
    });

    await expect(
      service.register({
        nama: 'Budi Santoso',
        email: 'budi@example.com',
        password: 'password123',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('login mengembalikan access_token jika kredensial valid', async () => {
    const passwordHash = await bcrypt.hash('password123', 10);
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      nama: 'Budi Santoso',
      email: 'budi@example.com',
      passwordHash,
      role: 'USER',
    });
    mockJwtService.sign.mockReturnValue('jwt-token-123');

    const res = await service.login({
      email: 'budi@example.com',
      password: 'password123',
    });

    expect(res).toEqual({ access_token: 'jwt-token-123' });
    expect(mockJwtService.sign).toHaveBeenCalledWith({
      sub: 'user-1',
      email: 'budi@example.com',
      role: 'USER',
    });
  });

  it('login melempar UnauthorizedException jika email tidak ditemukan', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);

    await expect(
      service.login({
        email: 'tidakada@example.com',
        password: 'password123',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('login melempar UnauthorizedException jika password salah', async () => {
    const passwordHash = await bcrypt.hash('password123', 10);
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'budi@example.com',
      passwordHash,
      role: 'USER',
    });

    await expect(
      service.login({
        email: 'budi@example.com',
        password: 'salahpassword',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
