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
import { TagsModule } from '../src/catalog/catalog.module.js';
import { TagsRepository } from '../src/catalog/catalog.repository.js';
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
describe('Catalog authorization', () => {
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
        TagsModule,
      ],
      providers: [JwtAuthProvider],
    })
      .overrideProvider(UsersRepository)
      .useValue({ findById: (id: string) => users.get(id) ?? null })
      .overrideProvider(TagsRepository)
      .useValue({
        listRandomTags: () => [{ id: itemId, label: 'Nước dùng đậm', icon: 'Soup' }],
        listTags: () => ({ items: [{ id: itemId, label: 'test' }], total: 1 }),
        listAmenities: () => ({ items: [], total: 0 }),
        createTag: (data: object) => ({ id: itemId, ...data }),
        updateTag: (_id: string, data: object) => ({ id: itemId, ...data }),
        attachTag: (restaurantId: string, tagId: string) => ({
          restaurantId,
          tagId,
        }),
        listRestaurantTags: () => [],
        listRestaurantAmenities: () => [],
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
  it('allows anonymous access to random tags without restaurant links', async () => {
    await request(app.getHttpServer())
      .get('/tags/random')
      .expect(200)
      .expect([{ id: itemId, label: 'Nước dùng đậm', icon: 'Soup' }]);
  });
  it('requires admin for catalog reads and writes', async () => {
    await request(app.getHttpServer()).get('/admin/tags').expect(401);
    await request(app.getHttpServer())
      .get('/admin/tags')
      .set('Authorization', `Bearer ${user}`)
      .expect(403);
    await request(app.getHttpServer())
      .post('/admin/tags')
      .set('Authorization', `Bearer ${user}`)
      .send({ label: 'test' })
      .expect(403);
    await request(app.getHttpServer())
      .get('/admin/amenities')
      .set('Authorization', `Bearer ${admin}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/admin/tags')
      .set('Authorization', `Bearer ${admin}`)
      .expect(200)
      .expect((response) => {
        expect(response.body.items[0]).toMatchObject({ id: itemId, label: 'test' });
      });
    await request(app.getHttpServer())
      .post('/admin/tags')
      .set('Authorization', `Bearer ${admin}`)
      .send({ label: 'test' })
      .expect(201);
    await request(app.getHttpServer())
      .patch(`/admin/tags/${itemId}`)
      .set('Authorization', `Bearer ${admin}`)
      .send({ label: 'updated' })
      .expect(200)
      .expect((response) => {
        expect(response.body).toMatchObject({ id: itemId, label: 'updated' });
      });
    await request(app.getHttpServer())
      .post(`/admin/restaurants/${adminId}/tags/${itemId}`)
      .set('Authorization', `Bearer ${admin}`)
      .expect(201);
  });
  it('allows public list and validates inputs', async () => {
    await request(app.getHttpServer())
      .get(`/restaurants/${adminId}/tags`)
      .expect(200);
    await request(app.getHttpServer())
      .get(`/restaurants/${adminId}/amenities`)
      .expect(200);
    await request(app.getHttpServer())
      .post('/admin/tags')
      .set('Authorization', `Bearer ${admin}`)
      .send({ label: '' })
      .expect(400);
    await request(app.getHttpServer())
      .post('/admin/restaurants/not-a-uuid/tags/invalid')
      .set('Authorization', `Bearer ${admin}`)
      .expect(400);
  });
});
