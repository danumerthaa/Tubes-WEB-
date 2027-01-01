import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CreateDestinasiDto,
  QueryDestinasiDto,
  TanyaAiDestinasiDto,
  UpdateDestinasiDto,
} from './dto/destinasi.dto';
import { DestinasiService } from './destinasi.service';

@ApiTags('Destinasi')
@Controller('destinasi')
export class DestinasiController {
  constructor(private readonly service: DestinasiService) {}

  @Get()
  @ApiOperation({
    summary: 'Daftar destinasi wisata dengan filter kategori, pencarian, dan pagination',
  })
  findAll(@Query() query: QueryDestinasiDto) {
    return this.service.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detail satu destinasi wisata berdasarkan ID' })
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Tambah destinasi wisata baru' })
  create(@Body() dto: CreateDestinasiDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Perbarui data destinasi wisata' })
  update(@Param('id') id: string, @Body() dto: UpdateDestinasiDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Hapus destinasi wisata' })
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }

  @Post(':id/tanya-ai')
  @ApiOperation({ summary: 'Tanya jawab AI dan highlight destinasi wisata' })
  tanyaAi(@Param('id') id: string, @Body() dto: TanyaAiDestinasiDto) {
    return this.service.tanyaAi(id, dto);
  }
}
