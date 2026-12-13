import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;

  const mockUser = {
    id: 'user-1',
    nama: 'Budi Santoso',
    email: 'budi@example.com',
    passwordHash: 'hashed-password',
    role: 'USER',
    minatWisata: null,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
  };

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('getMe mengembalikan profil user tanpa passwordHash', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(mockUser);

    const res = await service.getMe('user-1');

    expect(res).not.toHaveProperty('passwordHash');
    expect(res.id).toBe('user-1');
    expect(res.nama).toBe('Budi Santoso');
    expect(res.email).toBe('budi@example.com');
  });

  it('getMe melempar NotFoundException jika user tidak ditemukan', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);

    await expect(service.getMe('tidak-ada')).rejects.toThrow(NotFoundException);
  });

  it('updateMe memperbarui profil dan meng-hash password baru tanpa mengembalikan passwordHash', async () => {
    mockPrisma.user.findUnique
      .mockResolvedValueOnce(mockUser)
      .mockResolvedValueOnce(null);
    mockPrisma.user.update.mockImplementation(
      async ({ data }: { data: { nama?: string; email?: string; passwordHash?: string } }) => ({
        ...mockUser,
        ...data,
      }),
    );

    const res = await service.updateMe('user-1', {
      nama: 'Budi Wijaya',
      email: 'budi.baru@example.com',
      password: 'passwordbaru123',
    });

    expect(res).not.toHaveProperty('passwordHash');
    expect(res.nama).toBe('Budi Wijaya');
    expect(res.email).toBe('budi.baru@example.com');
    const updateCall = mockPrisma.user.update.mock.calls[0][0] as {
      data: { passwordHash: string };
    };
    expect(await bcrypt.compare('passwordbaru123', updateCall.data.passwordHash)).toBe(true);
  });

  it('updateMe mengizinkan menggunakan email milik sendiri', async () => {
    mockPrisma.user.findUnique
      .mockResolvedValueOnce(mockUser)
      .mockResolvedValueOnce(mockUser);
    mockPrisma.user.update.mockResolvedValue({
      ...mockUser,
      nama: 'Budi Baru',
    });

    const res = await service.updateMe('user-1', {
      nama: 'Budi Baru',
      email: 'budi@example.com',
    });

    expect(res.nama).toBe('Budi Baru');
  });

  it('updateMe melempar ConflictException jika email sudah dipakai akun lain', async () => {
    mockPrisma.user.findUnique
      .mockResolvedValueOnce(mockUser)
      .mockResolvedValueOnce({ id: 'user-2', email: 'lain@example.com' });

    await expect(
      service.updateMe('user-1', { email: 'lain@example.com' }),
    ).rejects.toThrow(ConflictException);
  });

  it('updateMe melempar NotFoundException jika user tidak ditemukan', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);

    await expect(
      service.updateMe('tidak-ada', { nama: 'Baru' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('deleteMe menghapus user dan mengembalikan pesan konfirmasi', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(mockUser);
    mockPrisma.user.delete.mockResolvedValue(mockUser);

    const res = await service.deleteMe('user-1');

    expect(res).toEqual({ message: 'Akun berhasil dihapus' });
    expect(mockPrisma.user.delete).toHaveBeenCalledWith({
      where: { id: 'user-1' },
    });
  });

  it('deleteMe melempar NotFoundException jika user tidak ditemukan', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);

    await expect(service.deleteMe('tidak-ada')).rejects.toThrow(NotFoundException);
  });
});
