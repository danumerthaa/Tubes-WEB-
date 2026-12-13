import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AiService } from '../ai/ai.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateItineraryDto,
  GenerateItineraryDto,
} from './dto/itinerary.dto';

@Injectable()
export class ItineraryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
  ) {}

  // Mengambil destinasi sesuai ID yang dipilih pengguna
  private async ambilDestinasi(destinasiIds: string[]) {
    const data = await this.prisma.destinasi.findMany({
      where: {
        id: { in: destinasiIds },
      },
    });

    if (data.length !== destinasiIds.length) {
      throw new NotFoundException(
        'Satu atau lebih destinasi tidak ditemukan.',
      );
    }

    const berdasarkanId = new Map(
      data.map((destinasi) => [destinasi.id, destinasi]),
    );

    return destinasiIds.map((id) => berdasarkanId.get(id)!);
  }

  // Membuat rencana perjalanan dan menghitung anggaran
  async create(dto: CreateItineraryDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: dto.userId },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException('Pengguna tidak ditemukan.');
    }

    const destinasi = await this.ambilDestinasi(dto.destinasiIds);

    const durasiHari = destinasi.reduce(
      (total, item) => total + item.durasi,
      0,
    );

    const totalAnggaran = destinasi.reduce(
      (total, item) => total + item.tiket,
      0,
    );

    const data = await this.prisma.itinerary.create({
      data: {
        judul: dto.judul,
        durasiHari,
        totalAnggaran,
        destinasiIds: dto.destinasiIds,
        userId: dto.userId,
      },
    });

    return {
      success: true,
      message: 'Rencana perjalanan berhasil dibuat.',
      data,
      perhitungan: {
        totalDestinasi: destinasi.length,
        durasiHari,
        totalAnggaran,
        keterangan:
          'Total anggaran tiket dihitung untuk satu orang.',
      },
    };
  }

  // Menampilkan ringkasan rencana perjalanan
  async ringkasan(id: string) {
    const itinerary = await this.prisma.itinerary.findUnique({
      where: { id },
    });

    if (!itinerary) {
      throw new NotFoundException(
        'Rencana perjalanan tidak ditemukan.',
      );
    }

    const destinasi = await this.ambilDestinasi(
      itinerary.destinasiIds,
    );

    return {
      success: true,
      data: {
        id: itinerary.id,
        judul: itinerary.judul,
        durasiHari: itinerary.durasiHari,
        totalAnggaran: itinerary.totalAnggaran,
        totalDestinasi: destinasi.length,
        destinasi: destinasi.map((item) => ({
          id: item.id,
          nama: item.nama,
          kategori: item.kategori,
          suasana: item.suasana,
          lokasi: item.lokasi,
          deskripsi: item.deskripsi,
          jamBuka: item.jamBuka,
          tiket: item.tiket,
          durasi: item.durasi,
        })),
        jadwal: itinerary.jadwalJson,
      },
    };
  }

  // Membuat jadwal perjalanan menggunakan AI
  async generate(dto: GenerateItineraryDto) {
    const itinerary = await this.prisma.itinerary.findUnique({
      where: { id: dto.itineraryId },
    });

    if (!itinerary) {
      throw new NotFoundException(
        'Rencana perjalanan tidak ditemukan.',
      );
    }

    const destinasi = await this.ambilDestinasi(
      itinerary.destinasiIds,
    );

    const informasiDestinasi = destinasi.map((item) => ({
      nama: item.nama,
      kategori: item.kategori,
      lokasi: item.lokasi,
      deskripsi: item.deskripsi,
      jamBuka: item.jamBuka,
      tiket: item.tiket,
      durasi: item.durasi,
      fasilitas: item.fasilitas,
    }));

    const prompt = `
Buatkan jadwal perjalanan wisata berdasarkan data berikut.

Judul perjalanan: ${itinerary.judul}
Durasi perjalanan: ${itinerary.durasiHari} hari
Total anggaran tiket per orang: Rp${itinerary.totalAnggaran}

Daftar destinasi:
${JSON.stringify(informasiDestinasi, null, 2)}

Ketentuan:
1. Susun jadwal dari hari pertama hingga hari terakhir.
2. Urutkan kunjungan berdasarkan destinasi yang tersedia.
3. Perhatikan jam buka setiap destinasi.
4. Berikan estimasi waktu dan aktivitas kunjungan.
5. Hindari jadwal yang terlalu padat.
6. Jangan menambahkan destinasi yang tidak ada dalam daftar.

Balas HANYA dengan JSON valid menggunakan struktur:
{
  "jadwal": [
    {
      "hari": 1,
      "agenda": [
        {
          "waktu": "08.00 - 10.00",
          "destinasi": "Nama destinasi",
          "aktivitas": "Deskripsi aktivitas",
          "estimasiBiaya": 10000
        }
      ]
    }
  ],
  "catatan": "Catatan perjalanan"
}
`;

    const hasilAi = await this.ai.generateText(
      prompt,
      'Kamu adalah perencana perjalanan wisata profesional. Buat jadwal yang realistis dan patuhi data destinasi.',
    );

    let jadwal: Prisma.InputJsonValue;
    let fallback = hasilAi.fallback;

    try {
      if (hasilAi.fallback) {
        throw new Error('AI fallback aktif.');
      }

      const teks = hasilAi.text
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, '')
        .trim();

      const parsed = JSON.parse(teks) as {
        jadwal?: unknown;
        catatan?: unknown;
      };

      if (!Array.isArray(parsed.jadwal)) {
        throw new Error('Format jadwal AI tidak valid.');
      }

      jadwal = parsed as Prisma.InputJsonValue;
    } catch {
      fallback = true;

      const jadwalLokal = [];
      let hari = 1;

      for (const item of destinasi) {
        for (let i = 0; i < item.durasi; i++) {
          jadwalLokal.push({
            hari,
            agenda: [
              {
                waktu: '09.00 - 15.00',
                destinasi: item.nama,
                aktivitas: `Mengunjungi ${item.nama}. ${item.deskripsi}`,
                estimasiBiaya: i === 0 ? item.tiket : 0,
              },
            ],
          });

          hari++;
        }
      }

      jadwal = {
        jadwal: jadwalLokal,
        catatan:
          'Jadwal sementara dibuat berdasarkan data destinasi. Aktifkan API AI untuk mendapatkan jadwal otomatis.',
      };
    }

    const data = await this.prisma.itinerary.update({
      where: { id: itinerary.id },
      data: {
        jadwalJson: jadwal,
        aiRencana: hasilAi.text,
      },
    });

    return {
      success: true,
      message: fallback
        ? 'Jadwal dibuat menggunakan mode cadangan.'
        : 'Jadwal perjalanan berhasil dibuat menggunakan AI.',
      provider: hasilAi.provider,
      fallback,
      data,
    };
  }
}
