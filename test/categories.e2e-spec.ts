import {
  StandardSchemaValidationPipe,
  type INestApplication,
} from '@nestjs/common';
import { AuthenticationModule, TokenService } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { JwtAuthProvider } from '../src/auth/jwt-auth.provider.js';
import { UsersRepository } from '../src/users/users.repository.js';
import { UsersModule } from '../src/users/users.module.js';
import { CategoriesModule } from '../src/categories/categories.module.js';
import { CategoriesRepository } from '../src/categories/categories.repository.js';
const adminId = 'd51e62ef-6967-493e-b0af-a92ad08805d7',
  userId = 'd51e62ef-6967-493e-b0af-a92ad08805d8',
  itemId = 'd51e62ef-6967-493e-b0af-a92ad08805d9';
const users = new Map([
  [
    adminId,
    {
      id: adminId,
      email: 'a@example.com',
      displayName: 'Admin',
      avatarUrl: null,
      role: 'admin',
    },
  ],
  [
    userId,
    {
      id: userId,
      email: 'u@example.com',
      displayName: 'User',
      avatarUrl: null,
      role: 'user',
    },
  ],
]);
describe('Category authorization', () => {
  let app: INestApplication<App>;
  let admin: string;
  let user: string;
  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [
        AuthenticationModule.forRoot({
          accessToken: {
            key: 'visaigon-e2e-secret-with-at-least-32-bytes',
            ttl: '7d',
          },
          refreshToken: false,
        }),
        AuthorizationModule.forRoot(),
        UsersModule,
        CategoriesModule,
      ],
      providers: [JwtAuthProvider],
    })
      .overrideProvider(UsersRepository)
      .useValue({ findById: (id: string) => users.get(id) ?? null })
      .overrideProvider(CategoriesRepository)
      .useValue({
        listCategories: () => ({
          items: [{ id: itemId, label: 'Phở' }],
          total: 1,
        }),
        createCategory: (data: object) => ({ id: itemId, ...data }),
        updateCategory: (_id: string, data: object) => ({
          id: itemId,
          ...data,
        }),
        deleteCategory: () => ({ id: itemId }),
        attachCategory: (restaurantId: string, categoryId: string) => ({
          restaurantId,
          categoryId,
        }),
        detachCategory: (restaurantId: string, categoryId: string) => ({
          restaurantId,
          categoryId,
        }),
        listRestaurantCategories: () => [],
      })
      .compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
    const tokens = module.get(TokenService);
    admin = (await tokens.issue(adminId)).accessToken;
    user = (await tokens.issue(userId)).accessToken;
  });
  afterAll(async () => {
    await app.close();
  });
  it('requires admin for managing and assigning categories', async () => {
    await request(app.getHttpServer()).get('/admin/categories').expect(401);
    await request(app.getHttpServer())
      .get('/admin/categories')
      .set('Authorization', `Bearer ${user}`)
      .expect(403);
    await request(app.getHttpServer())
      .post('/admin/categories')
      .set('Authorization', `Bearer ${user}`)
      .send({ label: 'Phở' })
      .expect(403);
    await request(app.getHttpServer())
      .post(`/admin/restaurants/${adminId}/categories/${itemId}`)
      .set('Authorization', `Bearer ${user}`)
      .expect(403);
    await request(app.getHttpServer())
      .get('/admin/categories')
      .set('Authorization', `Bearer ${admin}`)
      .expect(200)
      .expect((response) =>
        expect(response.body.items[0]).toMatchObject({
          id: itemId,
          label: 'Phở',
        }),
      );
  });
  it('supports category CRUD and restaurant assignment for admins', async () => {
    await request(app.getHttpServer())
      .post('/admin/categories')
      .set('Authorization', `Bearer ${admin}`)
      .send({ label: 'Phở', icon: 'Soup' })
      .expect(201);
    await request(app.getHttpServer())
      .patch(`/admin/categories/${itemId}`)
      .set('Authorization', `Bearer ${admin}`)
      .send({ label: 'Bún bò' })
      .expect(200);
    await request(app.getHttpServer())
      .get(`/admin/restaurants/${adminId}/categories`)
      .set('Authorization', `Bearer ${admin}`)
      .expect(200);
    await request(app.getHttpServer())
      .post(`/admin/restaurants/${adminId}/categories/${itemId}`)
      .set('Authorization', `Bearer ${admin}`)
      .expect(201);
    await request(app.getHttpServer())
      .delete(`/admin/restaurants/${adminId}/categories/${itemId}`)
      .set('Authorization', `Bearer ${admin}`)
      .expect(200);
    await request(app.getHttpServer())
      .delete(`/admin/categories/${itemId}`)
      .set('Authorization', `Bearer ${admin}`)
      .expect(200);
  });
  it('allows public restaurant category lists and rejects invalid input', async () => {
    await request(app.getHttpServer())
      .get(`/restaurants/${adminId}/categories`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/restaurants/invalid/categories')
      .expect(400);
    await request(app.getHttpServer())
      .post('/admin/categories')
      .set('Authorization', `Bearer ${admin}`)
      .send({ label: '' })
      .expect(400);
  });
});
