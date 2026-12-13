import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateKontakDto, UpdateKontakDto } from './dto/kontak.dto';
import { KontakService } from './kontak.service';

@ApiTags('Kontak')
@Controller('kontak')
export class KontakController {
  constructor(private readonly service: KontakService) {}

  @Post()
  create(@Body() dto: CreateKontakDto) {
    return this.service.create(dto);
  }

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateKontakDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}