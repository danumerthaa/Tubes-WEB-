import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AiService } from '../ai/ai.service';
import { PrismaService } from '../prisma/prisma.service';
import { KontakService } from './kontak.service';

describe('KontakService', () => {
  let service: KontakService;
  const mockPrisma = {
    pesanKontak: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };
  const mockAi = { generateText: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const mod = await Test.createTestingModule({
      providers: [
        KontakService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AiService, useValue: mockAi },
      ],
    }).compile();
    service = mod.get(KontakService);
  });

  it('create menyimpan pesan + hasil AI', async () => {
    mockAi.generateText.mockResolvedValue({ text: 'Balasan AI', provider: 'groq', fallback: false });
    mockPrisma.pesanKontak.create.mockResolvedValue({ id: '1', nama: 'Danu' });

    const res = await service.create({ nama: 'Danu', email: 'a@b.com', pesan: 'Halo wisata!' });
    expect(res.success).toBe(true);
    expect(mockPrisma.pesanKontak.create).toHaveBeenCalledTimes(1);
  });

  it('findAll mengembalikan daftar pesan', async () => {
    mockPrisma.pesanKontak.findMany.mockResolvedValue([{ id: '1' }]);
    const res = await service.findAll();
    expect(res.data).toHaveLength(1);
  });

  it('update melempar NotFoundException jika id tidak ada', async () => {
    mockPrisma.pesanKontak.findUnique.mockResolvedValue(null);
    await expect(service.update('404', { status: 'DIBACA' })).rejects.toThrow(NotFoundException);
  });

  it('remove menghapus pesan jika ada', async () => {
    mockPrisma.pesanKontak.findUnique.mockResolvedValue({ id: '1' });
    mockPrisma.pesanKontak.delete.mockResolvedValue({ id: '1' });
    const res = await service.remove('1');
    expect(res.success).toBe(true);
  });
});