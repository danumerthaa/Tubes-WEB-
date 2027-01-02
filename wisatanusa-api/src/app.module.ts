import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AiModule } from './ai/ai.module';
import { KontakModule } from './kontak/kontak.module';
import { DestinasiModule } from './destinasi/destinasi.module';
import { ItineraryModule } from './itinerary/itinerary.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { UlasanModule } from './ulasan/ulasan.module';
import { RekomendasiModule } from './rekomendasi/rekomendasi.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AiModule,
    KontakModule,
    DestinasiModule,
    ItineraryModule,
    AuthModule,
    UsersModule,
    UlasanModule,
    RekomendasiModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}