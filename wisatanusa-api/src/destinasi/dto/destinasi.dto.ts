import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const clean = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.replace(/<[^>]*>/g, '').trim() : value;

const cleanLower = ({ value }: { value: unknown }) =>
  typeof value === 'string'
    ? value.replace(/<[^>]*>/g, '').trim().toLowerCase()
    : value;

const parseBoolean = ({ value }: { value: unknown }) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase();
    if (lower === 'true' || lower === '1') return true;
    if (lower === 'false' || lower === '0') return false;
  }
  return value;
};

const parseFasilitas = ({ value }: { value: unknown }) => {
  if (Array.isArray(value)) {
    return value
      .map((item) =>
        typeof item === 'string' ? item.replace(/<[^>]*>/g, '').trim() : '',
      )
      .filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.replace(/<[^>]*>/g, '').trim())
      .filter(Boolean);
  }
  return value;
};

export class QueryDestinasiDto {
  @ApiPropertyOptional({ example: 'pantai', description: 'Filter kategori wisata' })
  @IsOptional()
  @Transform(cleanLower)
  @IsString()
  kategori?: string;

  @ApiPropertyOptional({ example: 'tenang', description: 'Filter suasana wisata' })
  @IsOptional()
  @Transform(cleanLower)
  @IsString()
  suasana?: string;

  @ApiPropertyOptional({
    example: 'pantai',
    description: 'Kata kunci pencarian pada nama, deskripsi, atau lokasi',
  })
  @IsOptional()
  @Transform(clean)
  @IsString()
  q?: string;

  @ApiPropertyOptional({ example: true, description: 'Filter destinasi unggulan' })
  @IsOptional()
  @Transform(parseBoolean)
  @IsBoolean()
  unggulan?: boolean;

  @ApiPropertyOptional({ example: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ example: 9, default: 9 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}

export class CreateDestinasiDto {
  @ApiPropertyOptional({
    example: 'pantai-biru',
    description: 'ID slug unik (opsional, dibuat otomatis dari nama jika kosong)',
  })
  @IsOptional()
  @Transform(cleanLower)
  @IsString()
  @Matches(/^[a-z0-9-]+$/, {
    message: 'ID hanya boleh berisi huruf kecil, angka, dan tanda hubung (-).',
  })
  id?: string;

  @ApiProperty({ example: 'Pantai Biru' })
  @Transform(clean)
  @IsString()
  @MinLength(3)
  nama: string;

  @ApiProperty({ example: 'pantai' })
  @Transform(cleanLower)
  @IsString()
  @IsNotEmpty()
  kategori: string;

  @ApiProperty({ example: 'tenang' })
  @Transform(cleanLower)
  @IsString()
  @IsNotEmpty()
  suasana: string;

  @ApiPropertyOptional({ example: 'Kecamatan Pesisir, Kabupaten XYZ' })
  @IsOptional()
  @Transform(clean)
  @IsString()
  @MinLength(3)
  lokasi?: string;

  @ApiProperty({
    example:
      'Pantai berpasir putih dengan ombak tenang, cocok untuk keluarga dan penikmat matahari terbenam.',
  })
  @Transform(clean)
  @IsString()
  @MinLength(10)
  deskripsi: string;

  @ApiProperty({ example: '06.00 - 18.00' })
  @Transform(clean)
  @IsString()
  @IsNotEmpty()
  jamBuka: string;

  @ApiProperty({ example: 10000 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  tiket: number;

  @ApiProperty({
    type: [String],
    example: ['Parkir', 'Toilet umum', 'Warung makan'],
  })
  @Transform(parseFasilitas)
  @IsArray()
  @IsString({ each: true })
  fasilitas: string[];

  @ApiPropertyOptional({ example: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  durasi?: number;

  @ApiProperty({ example: 'img/pantai-biru.jpg' })
  @Transform(clean)
  @IsString()
  @IsNotEmpty()
  gambar: string;

  @ApiPropertyOptional({ example: 'Hamparan pasir putih Pantai Biru' })
  @IsOptional()
  @Transform(clean)
  @IsString()
  alt?: string;

  @ApiPropertyOptional({ example: false, default: false })
  @IsOptional()
  @Transform(parseBoolean)
  @IsBoolean()
  unggulan?: boolean;
}

export class UpdateDestinasiDto {
  @ApiPropertyOptional({ example: 'Pantai Biru Indah' })
  @IsOptional()
  @Transform(clean)
  @IsString()
  @MinLength(3)
  nama?: string;

  @ApiPropertyOptional({ example: 'pantai' })
  @IsOptional()
  @Transform(cleanLower)
  @IsString()
  @IsNotEmpty()
  kategori?: string;

  @ApiPropertyOptional({ example: 'tenang' })
  @IsOptional()
  @Transform(cleanLower)
  @IsString()
  @IsNotEmpty()
  suasana?: string;

  @ApiPropertyOptional({ example: 'Kecamatan Pesisir, Kabupaten XYZ' })
  @IsOptional()
  @Transform(clean)
  @IsString()
  @MinLength(3)
  lokasi?: string;

  @ApiPropertyOptional({
    example: 'Pantai berpasir putih dengan ombak tenang dan spot foto baru.',
  })
  @IsOptional()
  @Transform(clean)
  @IsString()
  @MinLength(10)
  deskripsi?: string;

  @ApiPropertyOptional({ example: '06.00 - 18.00' })
  @IsOptional()
  @Transform(clean)
  @IsString()
  @IsNotEmpty()
  jamBuka?: string;

  @ApiPropertyOptional({ example: 15000 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  tiket?: number;

  @ApiPropertyOptional({
    type: [String],
    example: ['Parkir', 'Toilet umum', 'Gazebo'],
  })
  @IsOptional()
  @Transform(parseFasilitas)
  @IsArray()
  @IsString({ each: true })
  fasilitas?: string[];

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  durasi?: number;

  @ApiPropertyOptional({ example: 'img/pantai-biru.jpg' })
  @IsOptional()
  @Transform(clean)
  @IsString()
  @IsNotEmpty()
  gambar?: string;

  @ApiPropertyOptional({ example: 'Hamparan pasir putih Pantai Biru' })
  @IsOptional()
  @Transform(clean)
  @IsString()
  alt?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @Transform(parseBoolean)
  @IsBoolean()
  unggulan?: boolean;
}

export class TanyaAiDestinasiDto {
  @ApiPropertyOptional({
    example: 'Kapan waktu terbaik berkunjung dan apa yang perlu dipersiapkan?',
    description:
      'Pertanyaan spesifik seputar destinasi. Kosongkan untuk meminta highlight & tips kunjungan.',
  })
  @IsOptional()
  @Transform(clean)
  @IsString()
  @MaxLength(500)
  pertanyaan?: string;
}
