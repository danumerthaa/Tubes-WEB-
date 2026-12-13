import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StatusPesan } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';

const clean = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.replace(/<[^>]*>/g, '').trim() : value;

export class CreateKontakDto {
  @ApiProperty({ example: 'Putu Danu' })
  @Transform(clean)
  @IsString()
  @MinLength(3)
  nama: string;

  @ApiProperty({ example: 'danu@example.com' })
  @Transform(clean)
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Apakah Pantai Biru buka saat hari libur?' })
  @Transform(clean)
  @IsString()
  @MinLength(10)
  pesan: string;
}

export class UpdateKontakDto {
  @ApiPropertyOptional({ enum: StatusPesan })
  @IsOptional()
  @IsEnum(StatusPesan)
  status?: StatusPesan;
}