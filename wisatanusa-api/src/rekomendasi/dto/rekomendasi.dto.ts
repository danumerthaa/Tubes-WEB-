import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

const clean = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.replace(/<[^>]*>/g, '').trim() : value;

const cleanLower = ({ value }: { value: unknown }) =>
  typeof value === 'string'
    ? value.replace(/<[^>]*>/g, '').trim().toLowerCase()
    : value;

const parseJenis = ({ value }: { value: unknown }) => {
  if (Array.isArray(value)) {
    return value
      .map((item) =>
        typeof item === 'string'
          ? item.replace(/<[^>]*>/g, '').trim().toLowerCase()
          : '',
      )
      .filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.replace(/<[^>]*>/g, '').trim().toLowerCase())
      .filter(Boolean);
  }
  return value;
};

export class CreateRekomendasiDto {
  @ApiProperty({
    type: [String],
    example: ['pantai', 'alam'],
    description: 'Daftar jenis/kategori wisata yang diminati',
  })
  @Transform(parseJenis)
  @IsArray({ message: 'Jenis wisata harus berupa array.' })
  @ArrayMinSize(1, { message: 'Pilih minimal satu jenis wisata.' })
  @IsString({ each: true })
  jenis: string[];

  @ApiProperty({
    example: 'tenang',
    description: 'Suasana wisata yang diinginkan (misal: tenang, ramai)',
  })
  @Transform(cleanLower)
  @IsString()
  @IsNotEmpty({ message: 'Suasana wajib diisi.' })
  suasana: string;

  @ApiProperty({
    example: 100000,
    description: 'Anggaran tiket per orang dalam Rupiah',
  })
  @Type(() => Number)
  @IsInt({ message: 'Anggaran harus berupa angka bulat.' })
  @Min(0, { message: 'Anggaran tidak boleh negatif.' })
  anggaran: number;

  @ApiProperty({
    example: 1,
    description: 'Durasi kunjungan dalam hari',
  })
  @Type(() => Number)
  @IsInt({ message: 'Durasi harus berupa angka bulat.' })
  @Min(1, { message: 'Durasi kunjungan minimal 1 hari.' })
  durasi: number;

  @ApiPropertyOptional({
    example: 'Ingin tempat yang ramah keluarga dan banyak spot foto sunset.',
    description: 'Catatan atau preferensi tambahan untuk diolah AI',
  })
  @IsOptional()
  @Transform(clean)
  @IsString()
  @MaxLength(500)
  catatan?: string;

  @ApiPropertyOptional({
    example: 'clx123abc456',
    description: 'ID pengguna yang login (opsional)',
  })
  @IsOptional()
  @Transform(clean)
  @IsString()
  userId?: string;
}