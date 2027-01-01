import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User tidak ditemukan');

    const { passwordHash: _passwordHash, ...result } = user;
    return result;
  }

  async updateMe(userId: string, dto: UpdateUserDto) {
    await this.getMe(userId);

    if (dto.email) {
      const emailOwner = await this.prisma.user.findUnique({ where: { email: dto.email } });
      if (emailOwner && emailOwner.id !== userId) {
        throw new ConflictException('Email sudah digunakan akun lain');
      }
    }

    const data: { nama?: string; email?: string; passwordHash?: string } = {};
    if (dto.nama !== undefined) data.nama = dto.nama;
    if (dto.email !== undefined) data.email = dto.email;
    if (dto.password) {
      data.passwordHash = await bcrypt.hash(dto.password, 10);
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data,
    });

    const { passwordHash: _passwordHash, ...result } = updated;
    return result;
  }

  async deleteMe(userId: string) {
    await this.getMe(userId);
    await this.prisma.user.delete({ where: { id: userId } });
    return { message: 'Akun berhasil dihapus' };
  }
}