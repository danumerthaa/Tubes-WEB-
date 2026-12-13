import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { UlasanService } from './ulasan.service';

describe('UlasanService', () => {
  let service: UlasanService;

  const contohDestinasi = {
    id: 'pantai-biru',
    nama: 'Pantai Biru',
    kategori: 'pantai',
    suasana: 'tenang',
    lokasi: 'Kecamatan Pesisir, Kabupaten XYZ',
    deskripsi: 'Pantai berpasir putih dengan ombak tenang.',
    jamBuka: '06.00 - 18.00',
    tiket: 10000,
    fasilitas: ['Parkir', 'Toilet umum'],
    durasi: 1,
    gambar: 'img/pantai-biru.jpg',
    alt: 'Hamparan pasir putih Pantai Biru',
    unggulan: true,
  };

  const contohUser = {
    id: 'user-1',
    nama: 'Pengunjung Demo',
  };

  const contohUlasan = {
    id: 'ulasan-1',
    rating: 5,
    komentar: 'Pantainya sangat bersih dan ombaknya tenang.',
    userId: 'user-1',
    destinasiId: 'pantai-biru',
    createdAt: new Date('2026-12-10T08:00:00Z'),
    updatedAt: new Date('2026-12-10T08:00:00Z'),
    user: contohUser,
  };

  const mockPrisma = {
    destinasi: {
      findUnique: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
    },
    ulasan: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const mod = await Test.createTestingModule({
      providers: [
        UlasanService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = mod.get(UlasanService);
  });

  describe('findByDestinasi', () => {
    it('mengembalikan daftar ulasan beserta statistik rating dan meta pagination', async () => {
      mockPrisma.destinasi.findUnique.mockResolvedValue(contohDestinasi);
      mockPrisma.ulasan.findMany
        .mockResolvedValueOnce([contohUlasan])
        .mockResolvedValueOnce([{ rating: 5 }, { rating: 3 }]);

      const res = await service.findByDestinasi('pantai-biru', {
        page: 1,
        limit: 10,
      });

      expect(res.success).toBe(true);
      expect(res.data).toHaveLength(1);
      expect(res.meta).toEqual({
        destinasiId: 'pantai-biru',
        namaDestinasi: 'Pantai Biru',
        totalUlasan: 2,
        totalFiltered: 2,
        rataRataRating: 4,
        distribusiRating: { 1: 0, 2: 0, 3: 1, 4: 0, 5: 1 },
        page: 1,
        limit: 10,
        totalPages: 1,
      });
    });

    it('memfilter ulasan berdasarkan rating sambil tetap menjaga statistik total', async () => {
      mockPrisma.destinasi.findUnique.mockResolvedValue(contohDestinasi);
      mockPrisma.ulasan.findMany
        .mockResolvedValueOnce([contohUlasan])
        .mockResolvedValueOnce([{ rating: 5 }, { rating: 2 }]);

      const res = await service.findByDestinasi('pantai-biru', { rating: 5 });

      expect(res.meta.totalUlasan).toBe(2);
      expect(res.meta.totalFiltered).toBe(1);
      expect(res.meta.rataRataRating).toBe(3.5);
      expect(mockPrisma.ulasan.findMany).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          where: { destinasiId: 'pantai-biru', rating: 5 },
        }),
      );
    });

    it('melempar NotFoundException jika destinasi tidak ditemukan', async () => {
      mockPrisma.destinasi.findUnique.mockResolvedValue(null);

      await expect(service.findByDestinasi('tidak-ada')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('melempar BadRequestException jika ID destinasi kosong', async () => {
      await expect(service.findByDestinasi('   ')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('create', () => {
    it('membuat ulasan baru dengan userId dari JWT actor', async () => {
      mockPrisma.destinasi.findUnique.mockResolvedValue(contohDestinasi);
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'user-1' });
      mockPrisma.ulasan.create.mockResolvedValue(contohUlasan);

      const res = await service.create(
        {
          destinasiId: 'pantai-biru',
          rating: 5,
          komentar: 'Pantainya sangat bersih dan ombaknya tenang.',
        },
        { userId: 'user-1', role: 'USER' },
      );

      expect(res.success).toBe(true);
      expect(res.data.id).toBe('ulasan-1');
      expect(mockPrisma.ulasan.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            destinasiId: 'pantai-biru',
            userId: 'user-1',
            rating: 5,
            komentar: 'Pantainya sangat bersih dan ombaknya tenang.',
          },
        }),
      );
    });

    it('membuat ulasan dengan akun demo bawaan jika userId tidak disertakan', async () => {
      mockPrisma.destinasi.findUnique.mockResolvedValue(contohDestinasi);
      mockPrisma.user.findFirst.mockResolvedValue({ id: 'user-demo' });
      mockPrisma.ulasan.create.mockResolvedValue({
        ...contohUlasan,
        userId: 'user-demo',
      });

      const res = await service.create({
        destinasiId: 'pantai-biru',
        rating: 4,
        komentar: 'Sangat direkomendasikan untuk akhir pekan.',
      });

      expect(res.success).toBe(true);
      expect(mockPrisma.user.findFirst).toHaveBeenCalledWith({
        where: { email: 'user@wisatanusa.local' },
        select: { id: true },
      });
    });

    it('melempar NotFoundException jika destinasi tidak ditemukan', async () => {
      mockPrisma.destinasi.findUnique.mockResolvedValue(null);

      await expect(
        service.create({
          destinasiId: 'tidak-ada',
          rating: 5,
          komentar: 'Komentar valid minimal 5 huruf.',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('melempar NotFoundException jika userId eksplisit tidak ditemukan', async () => {
      mockPrisma.destinasi.findUnique.mockResolvedValue(contohDestinasi);
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.create({
          destinasiId: 'pantai-biru',
          userId: 'user-404',
          rating: 5,
          komentar: 'Komentar valid minimal 5 huruf.',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('melempar BadRequestException jika userId kosong dan database belum memiliki user', async () => {
      mockPrisma.destinasi.findUnique.mockResolvedValue(contohDestinasi);
      mockPrisma.user.findFirst.mockResolvedValue(null);

      await expect(
        service.create({
          destinasiId: 'pantai-biru',
          rating: 5,
          komentar: 'Komentar valid minimal 5 huruf.',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('update', () => {
    it('memperbarui ulasan milik pengguna sendiri', async () => {
      mockPrisma.ulasan.findUnique.mockResolvedValue(contohUlasan);
      mockPrisma.ulasan.update.mockResolvedValue({
        ...contohUlasan,
        rating: 4,
        komentar: 'Sudah diperbarui dengan info terbaru.',
      });

      const res = await service.update(
        'ulasan-1',
        { rating: 4, komentar: 'Sudah diperbarui dengan info terbaru.' },
        { userId: 'user-1', role: 'USER' },
      );

      expect(res.success).toBe(true);
      expect(res.data.rating).toBe(4);
    });

    it('mengizinkan ADMIN memperbarui ulasan milik pengguna lain', async () => {
      mockPrisma.ulasan.findUnique.mockResolvedValue(contohUlasan);
      mockPrisma.ulasan.update.mockResolvedValue({
        ...contohUlasan,
        rating: 3,
      });

      const res = await service.update(
        'ulasan-1',
        { rating: 3 },
        { userId: 'admin-1', role: 'ADMIN' },
      );

      expect(res.success).toBe(true);
      expect(res.data.rating).toBe(3);
    });

    it('melempar BadRequestException jika tidak ada field yang diubah', async () => {
      await expect(service.update('ulasan-1', {})).rejects.toThrow(
        BadRequestException,
      );
    });

    it('melempar NotFoundException jika ulasan tidak ditemukan', async () => {
      mockPrisma.ulasan.findUnique.mockResolvedValue(null);

      await expect(
        service.update('ulasan-404', { rating: 4 }),
      ).rejects.toThrow(NotFoundException);
    });

    it('melempar ForbiddenException jika pengguna lain mencoba mengubah ulasan', async () => {
      mockPrisma.ulasan.findUnique.mockResolvedValue(contohUlasan);

      await expect(
        service.update(
          'ulasan-1',
          { rating: 1 },
          { userId: 'user-lain', role: 'USER' },
        ),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('remove', () => {
    it('menghapus ulasan milik pengguna sendiri', async () => {
      mockPrisma.ulasan.findUnique.mockResolvedValue(contohUlasan);
      mockPrisma.ulasan.delete.mockResolvedValue(contohUlasan);

      const res = await service.remove('ulasan-1', {
        userId: 'user-1',
        role: 'USER',
      });

      expect(res.success).toBe(true);
      expect(mockPrisma.ulasan.delete).toHaveBeenCalledWith({
        where: { id: 'ulasan-1' },
      });
    });

    it('melempar NotFoundException jika ulasan tidak ditemukan', async () => {
      mockPrisma.ulasan.findUnique.mockResolvedValue(null);

      await expect(service.remove('ulasan-404')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('melempar ForbiddenException jika pengguna lain mencoba menghapus ulasan', async () => {
      mockPrisma.ulasan.findUnique.mockResolvedValue(contohUlasan);

      await expect(
        service.remove('ulasan-1', { userId: 'user-lain', role: 'USER' }),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
