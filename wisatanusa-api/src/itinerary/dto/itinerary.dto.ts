import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

const clean = ({ value }: { value: unknown }) =>
  typeof value === 'string'
    ? value.replace(/<[^>]*>/g, '').trim()
    : value;

const cleanIds = ({ value }: { value: unknown }) =>
  Array.isArray(value)
    ? value
        .map((id) =>
          typeof id === 'string'
            ? id.replace(/<[^>]*>/g, '').trim()
            : '',
        )
        .filter(Boolean)
    : value;

export class CreateItineraryDto {
  @ApiProperty({ example: 'Liburan Keluarga di Kabupaten XYZ' })
  @Transform(clean)
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  judul: string;

  @ApiProperty({
    example: ['pantai-biru', 'desa-lestari'],
    description: 'Daftar ID destinasi yang dipilih.',
  })
  @Transform(cleanIds)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ArrayUnique()
  @IsString({ each: true })
  destinasiIds: string[];

  @ApiProperty({
    example: 'ID_USER',
    description: 'ID pengguna. Sementara menunggu integrasi JWT.',
  })
  @Transform(clean)
  @IsString()
  @IsNotEmpty()
  userId: string;
}

export class UpdateItineraryDto {
  @ApiPropertyOptional({ example: 'Liburan Akhir Pekan' })
  @IsOptional()
  @Transform(clean)
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  judul?: string;

  @ApiPropertyOptional({
    example: ['pantai-biru', 'desa-lestari'],
  })
  @IsOptional()
  @Transform(cleanIds)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ArrayUnique()
  @IsString({ each: true })
  destinasiIds?: string[];
}

export class GenerateItineraryDto {
  @ApiProperty({
    example: 'cm123456789',
    description: 'ID itinerary yang akan dibuatkan jadwal AI.',
  })
  @Transform(clean)
  @IsString()
  @IsNotEmpty()
  itineraryId: string;
}
