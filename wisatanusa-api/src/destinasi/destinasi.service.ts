import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AiService } from '../ai/ai.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateDestinasiDto,
  QueryDestinasiDto,
  TanyaAiDestinasiDto,
  UpdateDestinasiDto,
} from './dto/destinasi.dto';

@Injectable()
export class DestinasiService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
  ) {}

  private slugify(text: string): string {
    const slug = text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
    return slug || `destinasi-${Date.now()}`;
  }

  async findAll(query: QueryDestinasiDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 9;
    const skip = (page - 1) * limit;

    const where: Prisma.DestinasiWhereInput = {};

    if (query.kategori) {
      where.kategori = { equals: query.kategori, mode: 'insensitive' };
    }

    if (query.suasana) {
      where.suasana = { equals: query.suasana, mode: 'insensitive' };
    }

    if (query.unggulan !== undefined) {
      where.unggulan = query.unggulan;
    }

    if (query.q) {
      where.OR = [
        { nama: { contains: query.q, mode: 'insensitive' } },
        { deskripsi: { contains: query.q, mode: 'insensitive' } },
        { lokasi: { contains: query.q, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.destinasi.findMany({
        where,
        orderBy: [{ unggulan: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
      }),
      this.prisma.destinasi.count({ where }),
    ]);

    return {
      success: true,
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async findOne(id: string) {
    const data = await this.prisma.destinasi.findUnique({ where: { id } });
    if (!data) {
      throw new NotFoundException('Destinasi tidak ditemukan.');
    }
    return { success: true, data };
  }

  async create(dto: CreateDestinasiDto) {
    const id = dto.id ? this.slugify(dto.id) : this.slugify(dto.nama);
    const ada = await this.prisma.destinasi.findUnique({ where: { id } });
    if (ada) {
      throw new ConflictException(
        'Destinasi dengan ID tersebut sudah terdaftar.',
      );
    }

    const data = await this.prisma.destinasi.create({
      data: {
        id,
        nama: dto.nama,
        kategori: dto.kategori,
        suasana: dto.suasana,
        lokasi: dto.lokasi ?? 'Kabupaten XYZ',
        deskripsi: dto.deskripsi,
        jamBuka: dto.jamBuka,
        tiket: dto.tiket,
        fasilitas: dto.fasilitas,
        durasi: dto.durasi ?? 1,
        gambar: dto.gambar,
        alt: dto.alt || dto.nama,
        unggulan: dto.unggulan ?? false,
      },
    });

    return { success: true, data };
  }

  async update(id: string, dto: UpdateDestinasiDto) {
    const ada = await this.prisma.destinasi.findUnique({ where: { id } });
    if (!ada) {
      throw new NotFoundException('Destinasi tidak ditemukan.');
    }

    const updateData: Prisma.DestinasiUpdateInput = {};
    if (dto.nama !== undefined) updateData.nama = dto.nama;
    if (dto.kategori !== undefined) updateData.kategori = dto.kategori;
    if (dto.suasana !== undefined) updateData.suasana = dto.suasana;
    if (dto.lokasi !== undefined) updateData.lokasi = dto.lokasi;
    if (dto.deskripsi !== undefined) updateData.deskripsi = dto.deskripsi;
    if (dto.jamBuka !== undefined) updateData.jamBuka = dto.jamBuka;
    if (dto.tiket !== undefined) updateData.tiket = dto.tiket;
    if (dto.fasilitas !== undefined) updateData.fasilitas = dto.fasilitas;
    if (dto.durasi !== undefined) updateData.durasi = dto.durasi;
    if (dto.gambar !== undefined) updateData.gambar = dto.gambar;
    if (dto.alt !== undefined) updateData.alt = dto.alt;
    if (dto.unggulan !== undefined) updateData.unggulan = dto.unggulan;

    const data = await this.prisma.destinasi.update({
      where: { id },
      data: updateData,
    });

    return { success: true, data };
  }

  async remove(id: string) {
    const ada = await this.prisma.destinasi.findUnique({ where: { id } });
    if (!ada) {
      throw new NotFoundException('Destinasi tidak ditemukan.');
    }

    await this.prisma.destinasi.delete({ where: { id } });
    return { success: true, message: 'Destinasi dihapus.' };
  }

  async tanyaAi(id: string, dto: TanyaAiDestinasiDto) {
    const destinasi = await this.prisma.destinasi.findUnique({ where: { id } });
    if (!destinasi) {
      throw new NotFoundException('Destinasi tidak ditemukan.');
    }

    const tiketFormat = `Rp${destinasi.tiket.toLocaleString('id-ID')}`;
    const fasilitasTeks =
      destinasi.fasilitas.length > 0
        ? destinasi.fasilitas.join(', ')
        : 'Fasilitas standar wisata';

    const konteks = [
      `Nama: ${destinasi.nama}`,
      `Kategori: ${destinasi.kategori}`,
      `Suasana: ${destinasi.suasana}`,
      `Lokasi: ${destinasi.lokasi}`,
      `Jam buka: ${destinasi.jamBuka}`,
      `Harga tiket: ${tiketFormat}`,
      `Estimasi durasi: ${destinasi.durasi} hari`,
      `Fasilitas: ${fasilitasTeks}`,
      `Deskripsi: ${destinasi.deskripsi}`,
    ].join('\n');

    const pertanyaan = dto.pertanyaan?.trim() ?? '';
    const prompt = pertanyaan
      ? `Berikut data destinasi wisata:\n${konteks}\n\nPertanyaan pengunjung: "${pertanyaan}"\nJawab dengan ramah, akurat sesuai data di atas, ringkas (maksimal 4 kalimat), dan tambahkan 1 tips kunjungan praktis.`
      : `Berikut data destinasi wisata:\n${konteks}\n\nBuatkan highlight menarik dan tips kunjungan singkat (maksimal 4 kalimat) agar pengunjung tertarik datang ke ${destinasi.nama}.`;

    const aiRes = await this.ai.generateText(prompt);

    const highlight = [
      `Kategori ${destinasi.kategori} dengan suasana ${destinasi.suasana} di ${destinasi.lokasi}.`,
      `Buka pukul ${destinasi.jamBuka} dengan tiket masuk ${tiketFormat} (estimasi kunjungan ${destinasi.durasi} hari).`,
      `Fasilitas tersedia: ${fasilitasTeks}.`,
    ];

    const jawaban = aiRes.fallback
      ? this.buatFallbackJawaban(destinasi, pertanyaan, tiketFormat, fasilitasTeks)
      : aiRes.text;

    return {
      success: true,
      data: {
        destinasiId: destinasi.id,
        namaDestinasi: destinasi.nama,
        pertanyaan: pertanyaan || 'Ringkasan highlight & tips kunjungan',
        jawaban,
        highlight,
        provider: aiRes.provider,
        fallback: aiRes.fallback,
      },
    };
  }

  private buatFallbackJawaban(
    destinasi: {
      nama: string;
      kategori: string;
      suasana: string;
      lokasi: string;
      deskripsi: string;
      jamBuka: string;
      durasi: number;
    },
    pertanyaan: string,
    tiketFormat: string,
    fasilitasTeks: string,
  ): string {
    const q = pertanyaan.toLowerCase();

    if (q.includes('tiket') || q.includes('harga') || q.includes('biaya')) {
      return `Tiket masuk ${destinasi.nama} adalah ${tiketFormat} per orang. Kamu juga bisa menikmati fasilitas ${fasilitasTeks} saat berkunjung.`;
    }
    if (q.includes('jam') || q.includes('buka') || q.includes('waktu')) {
      return `${destinasi.nama} buka pukul ${destinasi.jamBuka}. Disarankan datang lebih awal agar suasana ${destinasi.suasana} terasa lebih nyaman.`;
    }
    if (q.includes('fasilitas')) {
      return `Fasilitas yang tersedia di ${destinasi.nama} meliputi: ${fasilitasTeks}.`;
    }
    if (q.includes('lokasi') || q.includes('alamat') || q.includes('dimana') || q.includes('di mana')) {
      return `${destinasi.nama} berlokasi di ${destinasi.lokasi}, cocok dikunjungi dengan estimasi durasi ${destinasi.durasi} hari.`;
    }

    return `${destinasi.nama} adalah destinasi wisata ${destinasi.kategori} bernuansa ${destinasi.suasana} di ${destinasi.lokasi}. ${destinasi.deskripsi} Buka pukul ${destinasi.jamBuka} dengan tiket ${tiketFormat} dan fasilitas ${fasilitasTeks}.`;
  }
}
