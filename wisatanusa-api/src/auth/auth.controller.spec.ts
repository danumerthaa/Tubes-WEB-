import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;

  const mockAuthService = {
    register: jest.fn(),
    login: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: mockAuthService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('register meneruskan DTO ke AuthService.register', async () => {
    const expected = {
      id: 'user-1',
      nama: 'Budi Santoso',
      email: 'budi@example.com',
      role: 'USER',
    };
    mockAuthService.register.mockResolvedValue(expected);

    const dto = {
      nama: 'Budi Santoso',
      email: 'budi@example.com',
      password: 'password123',
    };
    const res = await controller.register(dto);

    expect(res).toEqual(expected);
    expect(mockAuthService.register).toHaveBeenCalledWith(dto);
  });

  it('login meneruskan DTO ke AuthService.login', async () => {
    mockAuthService.login.mockResolvedValue({ access_token: 'jwt-token-123' });

    const dto = {
      email: 'budi@example.com',
      password: 'password123',
    };
    const res = await controller.login(dto);

    expect(res).toEqual({ access_token: 'jwt-token-123' });
    expect(mockAuthService.login).toHaveBeenCalledWith(dto);
  });
});
