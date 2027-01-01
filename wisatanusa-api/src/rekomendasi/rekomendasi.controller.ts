import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CreateRekomendasiDto } from './dto/rekomendasi.dto';
import { RekomendasiService } from './rekomendasi.service';

@ApiTags('Rekomendasi')
@Controller('rekomendasi')
export class RekomendasiController {
  constructor(private readonly service: RekomendasiService) {}

  @Post()
  @ApiOperation({
    summary:
      'Hitung skor destinasi, olah alasan personal AI, dan simpan log rekomendasi',
  })
  create(@Body() dto: CreateRekomendasiDto) {
    return this.service.create(dto);
  }

  @Get('riwayat')
  @ApiOperation({ summary: 'Ambil daftar riwayat rekomendasi AI' })
  @ApiQuery({
    name: 'userId',
    required: false,
    description: 'Filter riwayat berdasarkan ID pengguna (opsional)',
  })
  findAllRiwayat(@Query('userId') userId?: string) {
    return this.service.findAllRiwayat(userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Hapus satu entri riwayat rekomendasi' })
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}