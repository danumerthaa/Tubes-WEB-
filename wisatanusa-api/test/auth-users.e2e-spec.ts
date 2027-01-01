import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { PrismaService } from '../src/prisma/prisma.service';

interface InMemoryUser {
  id: string;
  nama: string;
  email: string;
  passwordHash: string;
  role: 'USER' | 'ADMIN';
  minatWisata: string | null;
  createdAt: Date;
  updatedAt: Date;
}

describe('Auth & Users (e2e)', () => {
  let app: INestApplication<App>;
  let users: InMemoryUser[] = [];

  const mockPrismaService = {
    user: {
      findUnique: jest.fn(async ({ where }: { where: { id?: string; email?: string } }) => {
        return (
          users.find((u) =>
            where.id ? u.id === where.id : u.email === where.email,
          ) ?? null
        );
      }),
      create: jest.fn(
        async ({
          data,
        }: {
          data: { nama: string; email: string; passwordHash: string };
        }) => {
          const user: InMemoryUser = {
            id: `user-${users.length + 1}`,
            nama: data.nama,
            email: data.email,
            passwordHash: data.passwordHash,
            role: 'USER',
            minatWisata: null,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          users.push(user);
          return user;
        },
      ),
      update: jest.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string };
          data: { nama?: string; email?: string; passwordHash?: string };
        }) => {
          const idx = users.findIndex((u) => u.id === where.id);
          users[idx] = { ...users[idx], ...data, updatedAt: new Date() };
          return users[idx];
        },
      ),
      delete: jest.fn(async ({ where }: { where: { id: string } }) => {
        const idx = users.findIndex((u) => u.id === where.id);
        const [removed] = users.splice(idx, 1);
        return removed;
      }),
    },
  };

  beforeEach(async () => {
    users = [];
    jest.clearAllMocks();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrismaService)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('menjalankan alur lengkap register, login, getMe, updateMe, dan deleteMe', async () => {
    // 1. Register
    const regRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        nama: 'Budi Santoso',
        email: 'budi@example.com',
        password: 'password123',
      })
      .expect(201);

    const regBody = regRes.body as {
      id: string;
      nama: string;
      email: string;
      passwordHash?: string;
    };
    expect(regBody.id).toBe('user-1');
    expect(regBody.email).toBe('budi@example.com');
    expect(regBody.passwordHash).toBeUndefined();

    // 2. Duplicate register -> 409
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        nama: 'Budi Lain',
        email: 'budi@example.com',
        password: 'password123',
      })
      .expect(409);

    // 3. Protected endpoint without token -> 401
    await request(app.getHttpServer()).get('/api/users/me').expect(401);

    // 4. Login -> JWT access_token
    const loginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'budi@example.com',
        password: 'password123',
      })
      .expect(200);

    const { access_token } = loginRes.body as { access_token: string };
    expect(typeof access_token).toBe('string');

    // 5. GET /api/users/me with Bearer token
    const meRes = await request(app.getHttpServer())
      .get('/api/users/me')
      .set('Authorization', `Bearer ${access_token}`)
      .expect(200);

    const meBody = meRes.body as {
      id: string;
      nama: string;
      passwordHash?: string;
    };
    expect(meBody.id).toBe('user-1');
    expect(meBody.nama).toBe('Budi Santoso');
    expect(meBody.passwordHash).toBeUndefined();

    // 6. PATCH /api/users/me (update nama & password)
    const patchRes = await request(app.getHttpServer())
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${access_token}`)
      .send({
        nama: 'Budi Wijaya',
        password: 'passwordbaru123',
      })
      .expect(200);

    const patchBody = patchRes.body as { nama: string; passwordHash?: string };
    expect(patchBody.nama).toBe('Budi Wijaya');
    expect(patchBody.passwordHash).toBeUndefined();

    // 7. Login with new password works
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'budi@example.com',
        password: 'passwordbaru123',
      })
      .expect(200);

    // 8. Non-whitelisted field rejected -> 400
    await request(app.getHttpServer())
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${access_token}`)
      .send({ role: 'ADMIN' })
      .expect(400);

    // 9. DELETE /api/users/me
    const delRes = await request(app.getHttpServer())
      .delete('/api/users/me')
      .set('Authorization', `Bearer ${access_token}`)
      .expect(200);

    expect(delRes.body).toEqual({ message: 'Akun berhasil dihapus' });

    // 10. Subsequent GET /api/users/me returns 404
    await request(app.getHttpServer())
      .get('/api/users/me')
      .set('Authorization', `Bearer ${access_token}`)
      .expect(404);
  });
});
