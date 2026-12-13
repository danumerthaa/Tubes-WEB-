import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('UsersController', () => {
  let controller: UsersController;

  const mockUsersService = {
    getMe: jest.fn(),
    updateMe: jest.fn(),
    deleteMe: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: mockUsersService }],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('getMe memanggil UsersService.getMe dengan req.user.sub', async () => {
    const profile = {
      id: 'user-1',
      nama: 'Budi Santoso',
      email: 'budi@example.com',
      role: 'USER',
    };
    mockUsersService.getMe.mockResolvedValue(profile);

    const res = await controller.getMe({ user: { sub: 'user-1' } });

    expect(res).toEqual(profile);
    expect(mockUsersService.getMe).toHaveBeenCalledWith('user-1');
  });

  it('updateMe memanggil UsersService.updateMe dengan req.user.sub dan dto', async () => {
    const updated = {
      id: 'user-1',
      nama: 'Budi Wijaya',
      email: 'budi@example.com',
      role: 'USER',
    };
    mockUsersService.updateMe.mockResolvedValue(updated);

    const dto = { nama: 'Budi Wijaya' };
    const res = await controller.updateMe({ user: { sub: 'user-1' } }, dto);

    expect(res).toEqual(updated);
    expect(mockUsersService.updateMe).toHaveBeenCalledWith('user-1', dto);
  });

  it('deleteMe memanggil UsersService.deleteMe dengan req.user.sub', async () => {
    mockUsersService.deleteMe.mockResolvedValue({
      message: 'Akun berhasil dihapus',
    });

    const res = await controller.deleteMe({ user: { sub: 'user-1' } });

    expect(res).toEqual({ message: 'Akun berhasil dihapus' });
    expect(mockUsersService.deleteMe).toHaveBeenCalledWith('user-1');
  });
});
