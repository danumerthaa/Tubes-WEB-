import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const clean = ({ value }: { value: unknown }) =>
  typeof value === 'string'
    ? value
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/<[^>]*>/g, '')
        .trim()
    : value;

export class CreateUlasanDto {
  @ApiProperty({
    example: 'pantai-biru',
    description: 'ID destinasi wisata yang diulas',
  })
  @Transform(clean)
  @IsString({ message: 'ID destinasi harus berupa teks.' })
  @IsNotEmpty({ message: 'ID destinasi wajib diisi.' })
  destinasiId: string;

  @ApiProperty({
    example: 5,
    minimum: 1,
    maximum: 5,
    description: 'Rating destinasi dari 1 sampai 5',
  })
  @Type(() => Number)
  @IsInt({ message: 'Rating harus berupa bilangan bulat.' })
  @Min(1, { message: 'Rating minimal 1.' })
  @Max(5, { message: 'Rating maksimal 5.' })
  rating: number;

  @ApiProperty({
    example:
      'Pantainya sangat bersih, ombaknya tenang, dan fasilitas parkir cukup luas.',
    description: 'Komentar ulasan pengunjung (5-1000 karakter)',
  })
  @Transform(clean)
  @IsString({ message: 'Komentar harus berupa teks.' })
  @MinLength(5, { message: 'Komentar minimal 5 karakter.' })
  @MaxLength(1000, { message: 'Komentar maksimal 1000 karakter.' })
  komentar: string;

  @ApiPropertyOptional({
    example: 'cm123456789',
    description:
      'ID pengguna (opsional jika sudah login dengan JWT atau memakai akun demo bawaan)',
  })
  @IsOptional()
  @Transform(clean)
  @IsString({ message: 'userId harus berupa teks.' })
  @IsNotEmpty({ message: 'userId tidak boleh kosong jika disertakan.' })
  userId?: string;
}

export class UpdateUlasanDto {
  @ApiPropertyOptional({
    example: 4,
    minimum: 1,
    maximum: 5,
    description: 'Perubahan rating destinasi (1-5)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Rating harus berupa bilangan bulat.' })
  @Min(1, { message: 'Rating minimal 1.' })
  @Max(5, { message: 'Rating maksimal 5.' })
  rating?: number;

  @ApiPropertyOptional({
    example:
      'Pemandangannya tetap indah, hanya saja saat akhir pekan area parkir cukup padat.',
    description: 'Perubahan komentar ulasan (5-1000 karakter)',
  })
  @IsOptional()
  @Transform(clean)
  @IsString({ message: 'Komentar harus berupa teks.' })
  @MinLength(5, { message: 'Komentar minimal 5 karakter.' })
  @MaxLength(1000, { message: 'Komentar maksimal 1000 karakter.' })
  komentar?: string;

  @ApiPropertyOptional({
    example: 'cm123456789',
    description:
      'ID pengguna untuk verifikasi kepemilikan (opsional jika menggunakan JWT)',
  })
  @IsOptional()
  @Transform(clean)
  @IsString({ message: 'userId harus berupa teks.' })
  @IsNotEmpty({ message: 'userId tidak boleh kosong jika disertakan.' })
  userId?: string;
}

export class QueryUlasanDto {
  @ApiPropertyOptional({
    example: 5,
    minimum: 1,
    maximum: 5,
    description: 'Filter ulasan berdasarkan nilai rating tertentu',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Filter rating harus berupa bilangan bulat.' })
  @Min(1, { message: 'Filter rating minimal 1.' })
  @Max(5, { message: 'Filter rating maksimal 5.' })
  rating?: number;

  @ApiPropertyOptional({ example: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Halaman harus berupa bilangan bulat.' })
  @Min(1, { message: 'Halaman minimal 1.' })
  page?: number;

  @ApiPropertyOptional({ example: 20, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Limit harus berupa bilangan bulat.' })
  @Min(1, { message: 'Limit minimal 1.' })
  @Max(50, { message: 'Limit maksimal 50.' })
  limit?: number;
}

export class DeleteUlasanQueryDto {
  @ApiPropertyOptional({
    example: 'cm123456789',
    description:
      'ID pengguna untuk verifikasi kepemilikan (opsional jika menggunakan JWT)',
  })
  @IsOptional()
  @Transform(clean)
  @IsString({ message: 'userId harus berupa teks.' })
  @IsNotEmpty({ message: 'userId tidak boleh kosong jika disertakan.' })
  userId?: string;
}
