import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  CreateUlasanDto,
  DeleteUlasanQueryDto,
  QueryUlasanDto,
  UpdateUlasanDto,
} from './dto/ulasan.dto';
import { AuthActor, UlasanService } from './ulasan.service';

interface RequestWithOptionalUser {
  user?: {
    id?: string;
    userId?: string;
    sub?: string;
    role?: string;
  };
}

@ApiTags('Ulasan')
@Controller()
export class UlasanController {
  constructor(private readonly service: UlasanService) {}

  private extractActor(req?: RequestWithOptionalUser): AuthActor | undefined {
    const user = req?.user;
    if (!user) return undefined;
    const userId = user.userId ?? user.id ?? user.sub;
    if (!userId && !user.role) return undefined;
    return { userId, role: user.role };
  }

  @Get('destinasi/:id/ulasan')
  @ApiOperation({
    summary: 'Ambil daftar ulasan dan statistik rating untuk satu destinasi',
  })
  @ApiParam({ name: 'id', example: 'pantai-biru', description: 'ID destinasi' })
  @ApiResponse({ status: 200, description: 'Daftar ulasan berhasil diambil.' })
  @ApiResponse({ status: 404, description: 'Destinasi tidak ditemukan.' })
  findByDestinasi(
    @Param('id') destinasiId: string,
    @Query() query: QueryUlasanDto,
  ) {
    return this.service.findByDestinasi(destinasiId, query);
  }

  @Post('ulasan')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Tambah ulasan dan rating baru untuk destinasi' })
  @ApiResponse({ status: 201, description: 'Ulasan berhasil ditambahkan.' })
  @ApiResponse({ status: 400, description: 'Input tidak valid.' })
  @ApiResponse({
    status: 404,
    description: 'Destinasi atau pengguna tidak ditemukan.',
  })
  create(
    @Body() dto: CreateUlasanDto,
    @Req() req: RequestWithOptionalUser,
  ) {
    return this.service.create(dto, this.extractActor(req));
  }

  @Patch('ulasan/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ubah rating atau komentar ulasan yang sudah ada' })
  @ApiParam({ name: 'id', description: 'ID ulasan' })
  @ApiResponse({ status: 200, description: 'Ulasan berhasil diperbarui.' })
  @ApiResponse({
    status: 400,
    description: 'Minimal satu field harus diisi atau input tidak valid.',
  })
  @ApiResponse({
    status: 403,
    description: 'Tidak diizinkan mengubah ulasan pengguna lain.',
  })
  @ApiResponse({ status: 404, description: 'Ulasan tidak ditemukan.' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateUlasanDto,
    @Req() req: RequestWithOptionalUser,
  ) {
    return this.service.update(id, dto, this.extractActor(req));
  }

  @Delete('ulasan/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Hapus ulasan berdasarkan ID' })
  @ApiParam({ name: 'id', description: 'ID ulasan' })
  @ApiResponse({ status: 200, description: 'Ulasan berhasil dihapus.' })
  @ApiResponse({
    status: 403,
    description: 'Tidak diizinkan menghapus ulasan pengguna lain.',
  })
  @ApiResponse({ status: 404, description: 'Ulasan tidak ditemukan.' })
  remove(
    @Param('id') id: string,
    @Query() query: DeleteUlasanQueryDto,
    @Req() req: RequestWithOptionalUser,
  ) {
    return this.service.remove(id, this.extractActor(req), query.userId);
  }
}
