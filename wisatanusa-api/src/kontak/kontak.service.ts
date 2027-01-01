import { Injectable, NotFoundException } from '@nestjs/common';
import { AiService } from '../ai/ai.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateKontakDto, UpdateKontakDto } from './dto/kontak.dto';

@Injectable()
export class KontakService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
  ) {}

  async create(dto: CreateKontakDto) {
    const aiRes = await this.ai.generateText(
      `Klasifikasikan pesan wisata ini (pertanyaan/keluhan/saran) dan buat 1 kalimat draft balasan sopan.\nPesan: "${dto.pesan}"`,
    );

    const data = await this.prisma.pesanKontak.create({
      data: {
        nama: dto.nama,
        email: dto.email,
        pesan: dto.pesan,
        aiKategori: aiRes.fallback ? 'pertanyaan' : 'dianalisis-ai',
        aiDraftBalasan: aiRes.fallback
          ? `Halo ${dto.nama}, terima kasih telah menghubungi Diskominfo Kabupaten XYZ.`
          : aiRes.text,
      },
    });

    return { success: true, data };
  }

  async findAll() {
    const data = await this.prisma.pesanKontak.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    return { success: true, data };
  }

  async update(id: string, dto: UpdateKontakDto) {
    const ada = await this.prisma.pesanKontak.findUnique({ where: { id } });
    if (!ada) throw new NotFoundException('Pesan tidak ditemukan.');

    const data = await this.prisma.pesanKontak.update({
      where: { id },
      data: { status: dto.status },
    });
    return { success: true, data };
  }

  async remove(id: string) {
    const ada = await this.prisma.pesanKontak.findUnique({ where: { id } });
    if (!ada) throw new NotFoundException('Pesan tidak ditemukan.');

    await this.prisma.pesanKontak.delete({ where: { id } });
    return { success: true, message: 'Pesan dihapus.' };
  }
}