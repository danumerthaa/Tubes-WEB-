import { Injectable, NotFoundException } from '@nestjs/common';
import { Destinasi, Prisma } from '@prisma/client';
import { AiService } from '../ai/ai.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRekomendasiDto } from './dto/rekomendasi.dto';

export interface ItemRekomendasi {
  id: string;
  nama: string;
  kategori: string;
  suasana: string;
  lokasi: string;
  deskripsi: string;
  jamBuka: string;
  tiket: number;
  fasilitas: string[];
  durasi: number;
  gambar: string;
  alt: string;
  unggulan: boolean;
  skor: number;
  alasanPersonal: string;
}

interface ParsedAiRekomendasi {
  ringkasan?: string;
  alasan?: Record<string, string>;
}

@Injectable()
export class RekomendasiService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
  ) {}

  /**
   * Menghitung skor kecocokan (maksimal 100):
   * - jenis wisata cocok  : 40
   * - suasana cocok       : 25
   * - tiket sesuai budget : 25 (proporsional jika melebihi anggaran)
   * - durasi muat         : 10
   */
  private hitungSkor(destinasi: Destinasi, dto: CreateRekomendasiDto): number {
    let skor = 0;

    if (dto.jenis.includes(destinasi.kategori.toLowerCase())) {
      skor += 40;
    }

    if (destinasi.suasana.toLowerCase() === dto.suasana.toLowerCase()) {
      skor += 25;
    }

    if (destinasi.tiket <= dto.anggaran) {
      skor += 25;
    } else if (destinasi.tiket > 0) {
      skor += Math.round((25 * dto.anggaran) / destinasi.tiket);
    }

    if (destinasi.durasi <= dto.durasi) {
      skor += 10;
    }

    return Math.min(100, Math.max(0, skor));
  }

  private parseAiJson(rawText: string): ParsedAiRekomendasi | null {
    try {
      const cleaned = rawText
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
      const parsed: unknown = JSON.parse(cleaned);
      if (typeof parsed === 'object' && parsed !== null) {
        return parsed as ParsedAiRekomendasi;
      }
      return null;
    } catch {
      return null;
    }
  }

  private buatAlasanFallback(
    destinasi: Destinasi,
    dto: CreateRekomendasiDto,
    skor: number,
  ): string {
    const bagian: string[] = [];

    if (dto.jenis.includes(destinasi.kategori.toLowerCase())) {
      bagian.push(`kategori ${destinasi.kategori} sesuai minatmu`);
    }
    if (destinasi.suasana.toLowerCase() === dto.suasana.toLowerCase()) {
      bagian.push(`suasananya ${destinasi.suasana}`);
    }
    if (destinasi.tiket <= dto.anggaran) {
      bagian.push(
        `tiket Rp${destinasi.tiket.toLocaleString('id-ID')} masuk anggaranmu`,
      );
    }

    const dasar =
      bagian.length > 0
        ? `${destinasi.nama} cocok (${skor}%) karena ${bagian.join(', ')}.`
        : `${destinasi.nama} memperoleh skor kecocokan ${skor}% dengan estimasi kunjungan ${destinasi.durasi} hari.`;

    if (dto.catatan) {
      const fasilitasTeks =
        destinasi.fasilitas.length > 0
          ? ` Tersedia fasilitas ${destinasi.fasilitas.slice(0, 3).join(', ')} yang mendukung kebutuhanmu.`
          : '';
      return `${dasar}${fasilitasTeks}`;
    }

    return dasar;
  }

  private buatRingkasanFallback(
    topList: ItemRekomendasi[],
    dto: CreateRekomendasiDto,
  ): string {
    if (topList.length === 0) {
      return 'Belum ada data destinasi wisata yang tersedia di sistem saat ini.';
    }

    const utama = topList[0];
    const catatanTeks = dto.catatan
      ? ` dengan mempertimbangkan catatan "${dto.catatan}"`
      : '';

    return `Berdasarkan preferensi wisata ${dto.jenis.join(', ')} bernuansa ${dto.suasana} dengan anggaran Rp${dto.anggaran.toLocaleString('id-ID')}${catatanTeks}, destinasi paling direkomendasikan adalah ${utama.nama} (kecocokan ${utama.skor}%).`;
  }

  async create(dto: CreateRekomendasiDto, authUserId?: string) {
    const daftarDestinasi = await this.prisma.destinasi.findMany({
      orderBy: [{ unggulan: 'desc' }, { createdAt: 'desc' }],
    });

    const terurut = daftarDestinasi
      .map((d) => ({
        destinasi: d,
        skor: this.hitungSkor(d, dto),
      }))
      .sort((a, b) => b.skor - a.skor);

    const kandidatTop = terurut.slice(0, 5);
    const ringkasanKandidat = kandidatTop
      .map(
        ({ destinasi: d, skor }, idx) =>
          `${idx + 1}. ID: "${d.id}" | Nama: ${d.nama} | Kategori: ${d.kategori} | Suasana: ${d.suasana} | Tiket: Rp${d.tiket} | Durasi: ${d.durasi} hari | Fasilitas: ${d.fasilitas.join(', ') || '-'} | Skor: ${skor}%`,
      )
      .join('\n');

    const prompt = [
      'Preferensi pengguna:',
      `- Jenis wisata: ${dto.jenis.join(', ')}`,
      `- Suasana: ${dto.suasana}`,
      `- Anggaran per orang: Rp${dto.anggaran.toLocaleString('id-ID')}`,
      `- Durasi: ${dto.durasi} hari`,
      `- Catatan tambahan: ${dto.catatan || 'Tidak ada'}`,
      '',
      'Daftar destinasi terurut berdasarkan skor kecocokan:',
      ringkasanKandidat || 'Tidak ada destinasi.',
      '',
      'Tugasmu: Olah preferensi dan catatan di atas menjadi ringkasan rekomendasi serta alasan personal untuk masing-masing ID destinasi.',
      'Balas HANYA dalam format JSON valid tanpa markdown dengan struktur persis seperti berikut:',
      '{"ringkasan":"2 kalimat ringkasan rekomendasi personal","alasan":{"id-destinasi":"1-2 kalimat alasan personal spesifik mengapa destinasi ini cocok"}}',
    ].join('\n');

    const aiRes = await this.ai.generateText(
      prompt,
      'Kamu adalah asisten rekomendasi wisata Kabupaten XYZ. Selalu keluarkan JSON valid sesuai format yang diminta.',
    );

    const parsedAi = !aiRes.fallback ? this.parseAiJson(aiRes.text) : null;

    const rekomendasi: ItemRekomendasi[] = terurut.map(({ destinasi: d, skor }) => {
      const alasanAi = parsedAi?.alasan?.[d.id]?.trim();
      const alasanPersonal =
        alasanAi && alasanAi.length > 0
          ? alasanAi
          : this.buatAlasanFallback(d, dto, skor);

      return {
        id: d.id,
        nama: d.nama,
        kategori: d.kategori,
        suasana: d.suasana,
        lokasi: d.lokasi,
        deskripsi: d.deskripsi,
        jamBuka: d.jamBuka,
        tiket: d.tiket,
        fasilitas: d.fasilitas,
        durasi: d.durasi,
        gambar: d.gambar,
        alt: d.alt,
        unggulan: d.unggulan,
        skor,
        alasanPersonal,
      };
    });

    const aiRingkasan =
      parsedAi?.ringkasan?.trim() ||
      this.buatRingkasanFallback(rekomendasi, dto);

    // Validasi userId opsional agar tidak memicu foreign key error jika user tidak ditemukan
    let validUserId: string | null = null;
    const candidateUserId = authUserId ?? dto.userId;
    if (candidateUserId) {
      const userAda = await this.prisma.user.findUnique({
        where: { id: candidateUserId },
        select: { id: true },
      });
      if (userAda) {
        validUserId = userAda.id;
      }
    }

    const log = await this.prisma.rekomendasiLog.create({
      data: {
        userId: validUserId,
        jenis: dto.jenis,
        suasana: dto.suasana,
        anggaran: dto.anggaran,
        durasi: dto.durasi,
        catatan: dto.catatan ?? null,
        hasilJson: rekomendasi as unknown as Prisma.InputJsonValue,
        aiRingkasan,
      },
    });

    return {
      success: true,
      data: {
        id: log.id,
        preferensi: {
          jenis: log.jenis,
          suasana: log.suasana,
          anggaran: log.anggaran,
          durasi: log.durasi,
          catatan: log.catatan,
        },
        aiRingkasan,
        provider: aiRes.provider,
        fallback: aiRes.fallback,
        rekomendasi,
        createdAt: log.createdAt,
      },
    };
  }

  async findAllRiwayat(userId?: string) {
    const data = await this.prisma.rekomendasiLog.findMany({
      where: userId ? { userId } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    return {
      success: true,
      data,
    };
  }

  async remove(id: string) {
    const existing = await this.prisma.rekomendasiLog.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Riwayat rekomendasi tidak ditemukan.');
    }

    await this.prisma.rekomendasiLog.delete({ where: { id } });

    return {
      success: true,
      message: 'Riwayat rekomendasi berhasil dihapus.',
    };
  }
}