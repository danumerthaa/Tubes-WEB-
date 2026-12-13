import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AiService } from '../ai/ai.service';
import { PrismaService } from '../prisma/prisma.service';
import { RekomendasiService } from './rekomendasi.service';

describe('RekomendasiService', () => {
  let service: RekomendasiService;

  const daftarDestinasi = [
    {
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
      alt: 'Pantai Biru',
      unggulan: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'pasar-seni',
      nama: 'Pasar Seni Kota',
      kategori: 'budaya',
      suasana: 'ramai',
      lokasi: 'Pusat Kota, Kabupaten XYZ',
      deskripsi: 'Pusat kerajinan lokal dan pertunjukan budaya.',
      jamBuka: '09.00 - 21.00',
      tiket: 50000,
      fasilitas: ['Parkir', 'Kuliner'],
      durasi: 2,
      gambar: 'img/pasar-seni.jpg',
      alt: 'Pasar Seni Kota',
      unggulan: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const mockPrisma = {
    destinasi: {
      findMany: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
    rekomendasiLog: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      delete: jest.fn(),
    },
  };

  const mockAi = {
    generateText: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const mod = await Test.createTestingModule({
      providers: [
        RekomendasiService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AiService, useValue: mockAi },
      ],
    }).compile();

    service = mod.get(RekomendasiService);
  });

  it('create menghitung skor, memanggil AiService, dan menyimpan RekomendasiLog', async () => {
    mockPrisma.destinasi.findMany.mockResolvedValue(daftarDestinasi);
    mockAi.generateText.mockResolvedValue({
      text: JSON.stringify({
        ringkasan: 'Pantai Biru sangat cocok untuk liburan tenang dan hemat.',
        alasan: {
          'pantai-biru':
            'Sesuai dengan minat pantai, suasana tenang, dan catatan sunset.',
        },
      }),
      provider: 'groq',
      fallback: false,
    });
    mockPrisma.rekomendasiLog.create.mockResolvedValue({
      id: 'log-1',
      userId: null,
      jenis: ['pantai'],
      suasana: 'tenang',
      anggaran: 30000,
      durasi: 1,
      catatan: 'Ingin lihat sunset',
      hasilJson: [],
      aiRingkasan: 'Pantai Biru sangat cocok untuk liburan tenang dan hemat.',
      createdAt: new Date('2026-12-14T00:00:00Z'),
    });

    const res = await service.create({
      jenis: ['pantai'],
      suasana: 'tenang',
      anggaran: 30000,
      durasi: 1,
      catatan: 'Ingin lihat sunset',
    });

    expect(res.success).toBe(true);
    expect(res.data.id).toBe('log-1');
    expect(res.data.rekomendasi[0].id).toBe('pantai-biru');
    expect(res.data.rekomendasi[0].skor).toBe(100);
    expect(res.data.rekomendasi[0].alasanPersonal).toContain('minat pantai');
    expect(mockPrisma.rekomendasiLog.create).toHaveBeenCalledTimes(1);
  });

  it('create tetap menghasilkan alasan personal fallback saat AI fallback aktif', async () => {
    mockPrisma.destinasi.findMany.mockResolvedValue(daftarDestinasi);
    mockAi.generateText.mockResolvedValue({
      text: 'Mode AI belum memakai API key (fallback lokal aktif).',
      provider: 'fallback',
      fallback: true,
    });
    mockPrisma.rekomendasiLog.create.mockResolvedValue({
      id: 'log-2',
      userId: null,
      jenis: ['pantai'],
      suasana: 'tenang',
      anggaran: 30000,
      durasi: 1,
      catatan: null,
      hasilJson: [],
      aiRingkasan: 'Ringkasan fallback',
      createdAt: new Date(),
    });

    const res = await service.create({
      jenis: ['pantai'],
      suasana: 'tenang',
      anggaran: 30000,
      durasi: 1,
    });

    expect(res.success).toBe(true);
    expect(res.data.fallback).toBe(true);
    expect(res.data.rekomendasi[0].alasanPersonal).toContain('Pantai Biru');
  });

  it('findAllRiwayat mengembalikan daftar riwayat rekomendasi terbaru', async () => {
    mockPrisma.rekomendasiLog.findMany.mockResolvedValue([
      { id: 'log-1', suasana: 'tenang', anggaran: 50000 },
    ]);

    const res = await service.findAllRiwayat();
    expect(res.success).toBe(true);
    expect(res.data).toHaveLength(1);
    expect(mockPrisma.rekomendasiLog.findMany).toHaveBeenCalledWith({
      where: undefined,
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  });

  it('remove menghapus riwayat rekomendasi jika id ditemukan', async () => {
    mockPrisma.rekomendasiLog.findUnique.mockResolvedValue({ id: 'log-1' });
    mockPrisma.rekomendasiLog.delete.mockResolvedValue({ id: 'log-1' });

    const res = await service.remove('log-1');
    expect(res.success).toBe(true);
    expect(mockPrisma.rekomendasiLog.delete).toHaveBeenCalledWith({
      where: { id: 'log-1' },
    });
  });

  it('remove melempar NotFoundException jika id riwayat tidak ditemukan', async () => {
    mockPrisma.rekomendasiLog.findUnique.mockResolvedValue(null);

    await expect(service.remove('tidak-ada')).rejects.toThrow(
      NotFoundException,
    );
  });
});