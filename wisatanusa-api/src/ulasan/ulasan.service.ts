import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateUlasanDto,
  QueryUlasanDto,
  UpdateUlasanDto,
} from './dto/ulasan.dto';

export interface AuthActor {
  userId?: string;
  role?: string;
}

@Injectable()
export class UlasanService {
  constructor(private readonly prisma: PrismaService) {}

  private validateId(id: string, label: string): string {
    const trimmed = id?.trim();
    if (!trimmed) {
      throw new BadRequestException(`${label} tidak valid.`);
    }
    return trimmed;
  }

  private async ensureDestinasiExists(destinasiId: string) {
    const destinasi = await this.prisma.destinasi.findUnique({
      where: { id: destinasiId },
    });
    if (!destinasi) {
      throw new NotFoundException('Destinasi tidak ditemukan.');
    }
    return destinasi;
  }

  private async resolveCreateUserId(
    actor?: AuthActor,
    dtoUserId?: string,
  ): Promise<string> {
    const explicitUserId = actor?.userId ?? dtoUserId;
    if (explicitUserId) {
      const user = await this.prisma.user.findUnique({
        where: { id: explicitUserId },
        select: { id: true },
      });
      if (!user) {
        throw new NotFoundException('Pengguna tidak ditemukan.');
      }
      return user.id;
    }

    const demoUser =
      (await this.prisma.user.findFirst({
        where: { email: 'user@wisatanusa.local' },
        select: { id: true },
      })) ??
      (await this.prisma.user.findFirst({
        orderBy: { createdAt: 'asc' },
        select: { id: true },
      }));

    if (!demoUser) {
      throw new BadRequestException(
        'Pengguna tidak ditemukan. Sertakan userId yang valid atau jalankan seed database.',
      );
    }

    return demoUser.id;
  }

  private verifyOwnership(
    ownerUserId: string,
    actor: AuthActor | undefined,
    providedUserId: string | undefined,
    action: 'mengubah' | 'menghapus',
  ): void {
    if (actor?.role === 'ADMIN') return;
    const requestorId = actor?.userId ?? providedUserId;
    if (requestorId && requestorId !== ownerUserId) {
      throw new ForbiddenException(
        `Anda tidak memiliki izin untuk ${action} ulasan milik pengguna lain.`,
      );
    }
  }

  async findByDestinasi(destinasiId: string, query: QueryUlasanDto = {}) {
    const cleanDestinasiId = this.validateId(destinasiId, 'ID destinasi');
    const destinasi = await this.ensureDestinasiExists(cleanDestinasiId);

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.UlasanWhereInput = {
      destinasiId: cleanDestinasiId,
    };
    if (query.rating !== undefined) {
      where.rating = query.rating;
    }

    const [items, allRatings] = await Promise.all([
      this.prisma.ulasan.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              nama: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.ulasan.findMany({
        where: { destinasiId: cleanDestinasiId },
        select: { rating: true },
      }),
    ]);

    const distribusiRating: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };
    let totalSkor = 0;
    for (const u of allRatings) {
      totalSkor += u.rating;
      if (distribusiRating[u.rating] !== undefined) {
        distribusiRating[u.rating] += 1;
      }
    }

    const totalUlasan = allRatings.length;
    const rataRataRating =
      totalUlasan > 0 ? Number((totalSkor / totalUlasan).toFixed(1)) : 0;
    const totalFiltered =
      query.rating !== undefined
        ? (distribusiRating[query.rating] ?? 0)
        : totalUlasan;

    return {
      success: true,
      data: items,
      meta: {
        destinasiId: destinasi.id,
        namaDestinasi: destinasi.nama,
        totalUlasan,
        totalFiltered,
        rataRataRating,
        distribusiRating,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(totalFiltered / limit)),
      },
    };
  }

  async create(dto: CreateUlasanDto, actor?: AuthActor) {
    const cleanDestinasiId = this.validateId(dto.destinasiId, 'ID destinasi');
    await this.ensureDestinasiExists(cleanDestinasiId);
    const userId = await this.resolveCreateUserId(actor, dto.userId);

    const data = await this.prisma.ulasan.create({
      data: {
        destinasiId: cleanDestinasiId,
        userId,
        rating: dto.rating,
        komentar: dto.komentar,
      },
      include: {
        user: {
          select: {
            id: true,
            nama: true,
          },
        },
      },
    });

    return {
      success: true,
      message: 'Ulasan berhasil ditambahkan.',
      data,
    };
  }

  async update(id: string, dto: UpdateUlasanDto, actor?: AuthActor) {
    const cleanId = this.validateId(id, 'ID ulasan');

    if (dto.rating === undefined && dto.komentar === undefined) {
      throw new BadRequestException(
        'Minimal satu field (rating atau komentar) harus diisi untuk diperbarui.',
      );
    }

    const existing = await this.prisma.ulasan.findUnique({
      where: { id: cleanId },
    });
    if (!existing) {
      throw new NotFoundException('Ulasan tidak ditemukan.');
    }

    this.verifyOwnership(existing.userId, actor, dto.userId, 'mengubah');

    const updateData: Prisma.UlasanUpdateInput = {};
    if (dto.rating !== undefined) updateData.rating = dto.rating;
    if (dto.komentar !== undefined) updateData.komentar = dto.komentar;

    const data = await this.prisma.ulasan.update({
      where: { id: cleanId },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            nama: true,
          },
        },
      },
    });

    return {
      success: true,
      message: 'Ulasan berhasil diperbarui.',
      data,
    };
  }

  async remove(id: string, actor?: AuthActor, userId?: string) {
    const cleanId = this.validateId(id, 'ID ulasan');

    const existing = await this.prisma.ulasan.findUnique({
      where: { id: cleanId },
    });
    if (!existing) {
      throw new NotFoundException('Ulasan tidak ditemukan.');
    }

    this.verifyOwnership(existing.userId, actor, userId, 'menghapus');

    await this.prisma.ulasan.delete({
      where: { id: cleanId },
    });

    return {
      success: true,
      message: 'Ulasan berhasil dihapus.',
    };
  }
}
