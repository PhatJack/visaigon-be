import {
  StandardSchemaValidationPipe,
  type INestApplication,
} from '@nestjs/common';
import { AuthenticationModule, TokenService } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { Readable } from 'node:stream';
import { LocalDisk, StorageModule } from '@nestjs/storage';
import { LocalPhotosController } from '../src/restaurant-images/restaurant-images.controller.js';
import type { App } from 'supertest/types.js';
import { JwtAuthProvider } from '../src/auth/jwt-auth.provider.js';
import { UsersRepository } from '../src/users/users.repository.js';
import { UsersModule } from '../src/users/users.module.js';
import { CategoriesModule } from '../src/categories/categories.module.js';
import { CategoriesRepository } from '../src/categories/categories.repository.js';
const webp = Buffer.from(
  'UklGRhwAAABXRUJQVlA4TA8AAAAvC8ABAAcQ/Y/+ByKi/wEA',
  'base64',
);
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
  const photos = new LocalDisk({
    root: '.tmp/category-images-e2e',
    publicUrl: 'https://photos.example',
  });
  const put = vi.spyOn(photos, 'put').mockImplementation(async (key, body) => ({
    key,
    size: (body as Buffer).length,
    contentType: 'image/webp',
  }));
  let app: INestApplication<App>;
  let admin: string;
  let user: string;
  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [LocalPhotosController],
      imports: [
        StorageModule.forRoot({
          default: 'photos',
          disks: { photos },
        }),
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
        listDishCategories: () => [
          { id: itemId, label: 'Phở', slug: 'pho', type: 'DISH', image: null },
        ],
        listCategories: () => ({
          items: [{ id: itemId, label: 'Phở', type: 'DISH' }],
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
  it('allows anonymous access to all dish categories', async () => {
    await request(app.getHttpServer())
      .get('/categories/dishes')
      .expect(200)
      .expect([
        { id: itemId, label: 'Phở', slug: 'pho', type: 'DISH', image: null },
      ]);
  });
  it.each([
    'categories/photo.webp',
    'categories/776cc197-fd42-4a56-bf59-b8c5e4b5b127/Ảnh quán #1.webp',
    '776cc197-fd42-4a56-bf59-b8c5e4b5b127/Ảnh quán #1.webp',
  ])('serves the local image at %s', async (key) => {
    const buffer = webp;
    const get = vi.spyOn(photos, 'get').mockResolvedValueOnce({
      key,
      size: buffer.length,
      contentType: 'image/webp',
      lastModified: new Date(),
      metadata: {},
      body: Readable.from(buffer),
    });
    try {
      const response = await request(app.getHttpServer())
        .get(`/photos/${key.split('/').map(encodeURIComponent).join('/')}`)
        .expect(200)
        .expect('Content-Type', /image\/webp/);
      expect(response.body).toEqual(buffer);
      expect(get.mock.calls[0][0]).toBe(key);
    } finally {
      get.mockRestore();
    }
  });
  it('creates categories without requiring an image and accepts optional image updates', async () => {
    await request(app.getHttpServer())
      .post('/admin/categories')
      .set('Authorization', `Bearer ${admin}`)
      .send({ label: 'Bánh mì', type: 'DISH', slug: 'banh-mi' })
      .expect(201)
      .expect(({ body }) =>
        expect(body).toMatchObject({
          label: 'Bánh mì',
          type: 'DISH',
          slug: 'banh-mi',
        }),
      );
    await request(app.getHttpServer())
      .patch(`/admin/categories/${itemId}`)
      .set('Authorization', `Bearer ${admin}`)
      .send({
        label: 'Phở',
        type: 'DISH',
        slug: 'pho',
        image: 'https://photos.example/pho.webp',
      })
      .expect(200)
      .expect(({ body }) =>
        expect(body.image).toBe('https://photos.example/pho.webp'),
      );
    await request(app.getHttpServer())
      .patch(`/admin/categories/${itemId}`)
      .set('Authorization', `Bearer ${admin}`)
      .send({ label: 'Phở', type: 'DISH', slug: 'pho', image: null })
      .expect(200)
      .expect(({ body }) => expect(body.image).toBeNull());
  });
  it('protects image uploads and stores WebP without a backend 2 MB limit', async () => {
    await request(app.getHttpServer())
      .post('/admin/categories/image')
      .expect(401);
    await request(app.getHttpServer())
      .post('/admin/categories/image')
      .set('Authorization', `Bearer ${user}`)
      .expect(403);
    const buffer = Buffer.concat([webp, Buffer.alloc(2 * 1024 * 1024 + 8)]);
    buffer.writeUInt32LE(buffer.length - 8, 4);
    buffer.write('JUNK', webp.length);
    buffer.writeUInt32LE(2 * 1024 * 1024, webp.length + 4);
    await request(app.getHttpServer())
      .post('/admin/categories/image')
      .set('Authorization', `Bearer ${admin}`)
      .attach('image', buffer, 'Ảnh quán #1.webp')
      .expect(201)
      .expect(({ body }) =>
        expect(decodeURIComponent(body.imageUrl)).toMatch(
          /^https:\/\/photos\.example\/categories\/[\da-f-]+\/Ảnh quán #1\.webp$/,
        ),
      );
    const stored = put.mock.calls.at(-1)![1] as Buffer;
    expect(stored.equals(buffer)).toBe(true);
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
      .send({ label: 'Phở', type: 'DISH' })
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
          type: 'DISH',
        }),
      );
  });
  it('supports category CRUD and restaurant assignment for admins', async () => {
    await request(app.getHttpServer())
      .post('/admin/categories')
      .set('Authorization', `Bearer ${admin}`)
      .send({ label: 'Phở', type: 'DISH', slug: 'pho' })
      .expect(201);
    await request(app.getHttpServer())
      .patch(`/admin/categories/${itemId}`)
      .set('Authorization', `Bearer ${admin}`)
      .send({ label: 'Bún bò', type: 'DISH', slug: 'bun-bo' })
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
  it('creates and changes the category type', async () => {
    await request(app.getHttpServer())
      .post('/admin/categories')
      .set('Authorization', `Bearer ${admin}`)
      .send({ label: 'Nhà hàng', slug: 'nha-hang', type: 'VENUE_TYPE' })
      .expect(201)
      .expect(({ body }) => expect(body.type).toBe('VENUE_TYPE'));
    await request(app.getHttpServer())
      .patch(`/admin/categories/${itemId}`)
      .set('Authorization', `Bearer ${admin}`)
      .send({ label: 'Buffet', slug: 'buffet', type: 'SERVICE_STYLE' })
      .expect(200)
      .expect(({ body }) => expect(body.type).toBe('SERVICE_STYLE'));
  });
  it.each([undefined, null, '', 'TAG'])(
    'rejects missing or invalid category type %s on create and update',
    async (type) => {
      for (const method of ['post', 'patch'] as const) {
        await request(app.getHttpServer())
          [method](
            method === 'post'
              ? '/admin/categories'
              : `/admin/categories/${itemId}`,
          )
          .set('Authorization', `Bearer ${admin}`)
          .send({ label: 'Phở', slug: 'pho', type })
          .expect(400);
      }
    },
  );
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
  it.each([undefined, null, '', '   '])(
    'rejects missing or blank category slug %s',
    async (slug) => {
      await request(app.getHttpServer())
        .post('/admin/categories')
        .set('Authorization', `Bearer ${admin}`)
        .send({ label: 'Phở', type: 'DISH', slug })
        .expect(400);
    },
  );
  it('rejects the removed category icon field', async () => {
    await request(app.getHttpServer())
      .post('/admin/categories')
      .set('Authorization', `Bearer ${admin}`)
      .send({ label: 'Phở', type: 'DISH', slug: 'pho', icon: 'Soup' })
      .expect(400);
  });
});
