import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { CreateUlasanDto, UpdateUlasanDto } from './dto/ulasan.dto';
import { UlasanController } from './ulasan.controller';
import { UlasanService } from './ulasan.service';

describe('UlasanController', () => {
  let controller: UlasanController;

  const mockUlasanService = {
    findByDestinasi: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const mod = await Test.createTestingModule({
      controllers: [UlasanController],
      providers: [{ provide: UlasanService, useValue: mockUlasanService }],
    }).compile();

    controller = mod.get(UlasanController);
  });

  it('findByDestinasi memanggil service.findByDestinasi', async () => {
    mockUlasanService.findByDestinasi.mockResolvedValue({ success: true, data: [] });

    const res = await controller.findByDestinasi('pantai-biru', { rating: 5 });

    expect(res.success).toBe(true);
    expect(mockUlasanService.findByDestinasi).toHaveBeenCalledWith(
      'pantai-biru',
      { rating: 5 },
    );
  });

  it('create meneruskan actor dari req.user jika tersedia', async () => {
    mockUlasanService.create.mockResolvedValue({ success: true });

    const dto: CreateUlasanDto = {
      destinasiId: 'pantai-biru',
      rating: 5,
      komentar: 'Sangat bagus untuk liburan keluarga.',
    };

    await controller.create(dto, { user: { sub: 'user-jwt', role: 'USER' } });

    expect(mockUlasanService.create).toHaveBeenCalledWith(dto, {
      userId: 'user-jwt',
      role: 'USER',
    });
  });

  it('update meneruskan id, dto, dan actor ke service.update', async () => {
    mockUlasanService.update.mockResolvedValue({ success: true });

    const dto: UpdateUlasanDto = { rating: 4 };
    await controller.update('ulasan-1', dto, {});

    expect(mockUlasanService.update).toHaveBeenCalledWith(
      'ulasan-1',
      dto,
      undefined,
    );
  });

  it('remove meneruskan id, actor, dan query.userId ke service.remove', async () => {
    mockUlasanService.remove.mockResolvedValue({ success: true });

    await controller.remove(
      'ulasan-1',
      { userId: 'user-1' },
      { user: { id: 'user-1', role: 'USER' } },
    );

    expect(mockUlasanService.remove).toHaveBeenCalledWith(
      'ulasan-1',
      { userId: 'user-1', role: 'USER' },
      'user-1',
    );
  });

  describe('DTO validation & sanitization', () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    });

    it('membersihkan tag HTML dan script pada komentar CreateUlasanDto', async () => {
      const transformed = (await pipe.transform(
        {
          destinasiId: '  pantai-biru  ',
          rating: '5',
          komentar: '  <b>Indah sekali</b><script>alert(1)</script>  ',
        },
        { type: 'body', metatype: CreateUlasanDto },
      )) as CreateUlasanDto;

      expect(transformed.destinasiId).toBe('pantai-biru');
      expect(transformed.rating).toBe(5);
      expect(transformed.komentar).toBe('Indah sekali');
    });

    it('menolak rating di luar rentang 1-5 pada CreateUlasanDto', async () => {
      await expect(
        pipe.transform(
          {
            destinasiId: 'pantai-biru',
            rating: 6,
            komentar: 'Rating invalid lebih dari lima.',
          },
          { type: 'body', metatype: CreateUlasanDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('menolak komentar terlalu pendek setelah sanitasi', async () => {
      await expect(
        pipe.transform(
          {
            destinasiId: 'pantai-biru',
            rating: 4,
            komentar: '<b>ok</b>',
          },
          { type: 'body', metatype: CreateUlasanDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
