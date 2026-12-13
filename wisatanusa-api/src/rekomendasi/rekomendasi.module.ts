import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { RekomendasiController } from './rekomendasi.controller';
import { RekomendasiService } from './rekomendasi.service';

@Module({
  imports: [AiModule],
  controllers: [RekomendasiController],
  providers: [RekomendasiService],
  exports: [RekomendasiService],
})
export class RekomendasiModule {}