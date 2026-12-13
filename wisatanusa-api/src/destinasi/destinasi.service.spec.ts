import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AiService } from '../ai/ai.service';
import { PrismaService } from '../prisma/prisma.service';
import { DestinasiService } from './destinasi.service';

describe('DestinasiService', () => {
  let service: DestinasiService;

  const contohDestinasi = {
    id: 'pantai-biru',
    nama: 'Pantai Biru',
    kategori: 'pantai',
    suasana: 'tenang',
    lokasi: 'Kecamatan Pesisir, Kabupaten XYZ',
    deskripsi:
      'Pantai berpasir putih dengan ombak tenang, cocok untuk keluarga dan penikmat matahari terbenam.',
    jamBuka: '06.00 - 18.00',
    tiket: 10000,
    fasilitas: ['Parkir', 'Toilet umum', 'Warung makan'],
    durasi: 1,
    gambar: 'img/pantai-biru.jpg',
    alt: 'Hamparan pasir putih Pantai Biru',
    unggulan: true,
  };

  const mockPrisma = {
    destinasi: {
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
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
        DestinasiService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AiService, useValue: mockAi },
      ],
    }).compile();

    service = mod.get(DestinasiService);
  });

  it('findAll mengembalikan daftar destinasi beserta meta pagination', async () => {
    mockPrisma.destinasi.findMany.mockResolvedValue([contohDestinasi]);
    mockPrisma.destinasi.count.mockResolvedValue(1);

    const res = await service.findAll({
      kategori: 'pantai',
      q: 'biru',
      page: 1,
      limit: 6,
    });

    expect(res.success).toBe(true);
    expect(res.data).toHaveLength(1);
    expect(res.meta).toEqual({
      total: 1,
      page: 1,
      limit: 6,
      totalPages: 1,
    });
    expect(mockPrisma.destinasi.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 0,
        take: 6,
      }),
    );
  });

  it('findOne mengembalikan detail destinasi jika ditemukan', async () => {
    mockPrisma.destinasi.findUnique.mockResolvedValue(contohDestinasi);

    const res = await service.findOne('pantai-biru');
    expect(res.success).toBe(true);
    expect(res.data.nama).toBe('Pantai Biru');
  });

  it('findOne melempar NotFoundException jika id tidak ditemukan', async () => {
    mockPrisma.destinasi.findUnique.mockResolvedValue(null);

    await expect(service.findOne('tidak-ada')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('create membuat destinasi baru dengan slug otomatis dari nama', async () => {
    mockPrisma.destinasi.findUnique.mockResolvedValue(null);
    mockPrisma.destinasi.create.mockResolvedValue(contohDestinasi);

    const res = await service.create({
      nama: 'Pantai Biru',
      kategori: 'pantai',
      suasana: 'tenang',
      deskripsi:
        'Pantai berpasir putih dengan ombak tenang, cocok untuk keluarga.',
      jamBuka: '06.00 - 18.00',
      tiket: 10000,
      fasilitas: ['Parkir', 'Toilet umum'],
      gambar: 'img/pantai-biru.jpg',
    });

    expect(res.success).toBe(true);
    expect(mockPrisma.destinasi.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          id: 'pantai-biru',
          lokasi: 'Kabupaten XYZ',
          durasi: 1,
          unggulan: false,
        }),
      }),
    );
  });

  it('create melempar ConflictException jika ID sudah terdaftar', async () => {
    mockPrisma.destinasi.findUnique.mockResolvedValue(contohDestinasi);

    await expect(
      service.create({
        id: 'pantai-biru',
        nama: 'Pantai Biru',
        kategori: 'pantai',
        suasana: 'tenang',
        deskripsi: 'Pantai berpasir putih dengan ombak tenang.',
        jamBuka: '06.00 - 18.00',
        tiket: 10000,
        fasilitas: ['Parkir'],
        gambar: 'img/pantai-biru.jpg',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('update memperbarui data destinasi yang ada', async () => {
    mockPrisma.destinasi.findUnique.mockResolvedValue(contohDestinasi);
    mockPrisma.destinasi.update.mockResolvedValue({
      ...contohDestinasi,
      tiket: 15000,
    });

    const res = await service.update('pantai-biru', { tiket: 15000 });
    expect(res.success).toBe(true);
    expect(res.data.tiket).toBe(15000);
  });

  it('update melempar NotFoundException jika id tidak ada', async () => {
    mockPrisma.destinasi.findUnique.mockResolvedValue(null);

    await expect(
      service.update('tidak-ada', { tiket: 15000 }),
    ).rejects.toThrow(NotFoundException);
  });

  it('remove menghapus destinasi jika ada', async () => {
    mockPrisma.destinasi.findUnique.mockResolvedValue(contohDestinasi);
    mockPrisma.destinasi.delete.mockResolvedValue(contohDestinasi);

    const res = await service.remove('pantai-biru');
    expect(res.success).toBe(true);
    expect(mockPrisma.destinasi.delete).toHaveBeenCalledWith({
      where: { id: 'pantai-biru' },
    });
  });

  it('remove melempar NotFoundException jika id tidak ada', async () => {
    mockPrisma.destinasi.findUnique.mockResolvedValue(null);

    await expect(service.remove('tidak-ada')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('tanyaAi mengembalikan jawaban dari AiService beserta highlight', async () => {
    mockPrisma.destinasi.findUnique.mockResolvedValue(contohDestinasi);
    mockAi.generateText.mockResolvedValue({
      text: 'Waktu terbaik berkunjung ke Pantai Biru adalah sore hari menjelang matahari terbenam.',
      provider: 'groq',
      fallback: false,
    });

    const res = await service.tanyaAi('pantai-biru', {
      pertanyaan: 'Kapan waktu terbaik berkunjung?',
    });

    expect(res.success).toBe(true);
    expect(res.data.provider).toBe('groq');
    expect(res.data.fallback).toBe(false);
    expect(res.data.highlight).toHaveLength(3);
    expect(mockAi.generateText).toHaveBeenCalledTimes(1);
  });

  it('tanyaAi mengembalikan jawaban fallback kontekstual saat AI fallback aktif', async () => {
    mockPrisma.destinasi.findUnique.mockResolvedValue(contohDestinasi);
    mockAi.generateText.mockResolvedValue({
      text: 'Mode AI belum memakai API key (fallback lokal aktif).',
      provider: 'fallback',
      fallback: true,
    });

    const res = await service.tanyaAi('pantai-biru', {
      pertanyaan: 'Berapa harga tiket masuknya?',
    });

    expect(res.success).toBe(true);
    expect(res.data.fallback).toBe(true);
    expect(res.data.jawaban).toContain('Rp10.000');
  });

  it('tanyaAi melempar NotFoundException jika destinasi tidak ditemukan', async () => {
    mockPrisma.destinasi.findUnique.mockResolvedValue(null);

    await expect(service.tanyaAi('tidak-ada', {})).rejects.toThrow(
      NotFoundException,
    );
  });
});
