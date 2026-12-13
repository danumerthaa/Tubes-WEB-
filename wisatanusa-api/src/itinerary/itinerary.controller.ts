import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CreateItineraryDto,
  GenerateItineraryDto,
} from './dto/itinerary.dto';
import { ItineraryService } from './itinerary.service';

@ApiTags('Itinerary')
@Controller('itinerary')
export class ItineraryController {
  constructor(private readonly service: ItineraryService) {}

  @Post()
  @ApiOperation({ summary: 'Membuat rencana perjalanan wisata' })
  create(@Body() dto: CreateItineraryDto) {
    return this.service.create(dto);
  }

  @Get(':id/ringkasan')
  @ApiOperation({ summary: 'Melihat ringkasan rencana perjalanan' })
  ringkasan(@Param('id') id: string) {
    return this.service.ringkasan(id);
  }

  @Post('generate')
  @ApiOperation({ summary: 'Generate jadwal perjalanan menggunakan AI' })
  generate(@Body() dto: GenerateItineraryDto) {
    return this.service.generate(dto);
  }
}
