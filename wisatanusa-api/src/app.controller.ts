import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service';
import { PrismaService } from './prisma/prisma.service';

@ApiTags('Health')
@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly prisma: PrismaService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Root endpoint API' })
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  @ApiOperation({ summary: 'Cek status server dan koneksi database Neon' })
  async getHealth() {
    await this.prisma.$queryRaw`SELECT 1`;
    return {
      success: true,
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    };
  }
}