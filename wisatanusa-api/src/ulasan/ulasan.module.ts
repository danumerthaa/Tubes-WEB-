import { Module } from '@nestjs/common';
import { UlasanController } from './ulasan.controller';
import { UlasanService } from './ulasan.service';

@Module({
  controllers: [UlasanController],
  providers: [UlasanService],
  exports: [UlasanService],
})
export class UlasanModule {}
