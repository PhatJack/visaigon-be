import { NotFoundException, type INestApplication } from '@nestjs/common';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AdminPolicyModule } from '../src/auth/admin-policy.module.js';
import { ResponseEnvelopeInterceptor } from '../src/common/response/response-envelope.interceptor.js';
import { RestaurantsController } from '../src/restaurants/restaurants.controller.js';
import { RestaurantsService } from '../src/restaurants/restaurants.service.js';

describe('Restaurant sitemap endpoint', () => {
  let app: INestApplication<App>;
  const service = {
    listSitemap: vi.fn(),
    findBySlug: vi.fn(),
    findExtrasBySlug: vi.fn(),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [
        AuthenticationModule.forRoot({
          accessToken: {
            key: 'sitemap-e2e-secret-with-at-least-32-bytes',
            ttl: '7d',
          },
          refreshToken: false,
        }),
        AuthorizationModule.forRoot(),
        AdminPolicyModule,
      ],
      controllers: [RestaurantsController],
      providers: [{ provide: RestaurantsService, useValue: service }],
    }).compile();
    app = module.createNestApplication({ logger: false });
    app.setGlobalPrefix('v1');
    app.useGlobalInterceptors(
      new ResponseEnvelopeInterceptor(module.get(Reflector)),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('allows anonymous access and matches the static sitemap route before :slug', async () => {
    const data = [{ slug: 'quan-thu', updatedAt: '2026-12-14T00:00:00.000Z' }];
    service.listSitemap.mockResolvedValue(data);
    await request(app.getHttpServer())
      .get('/v1/restaurants/sitemap')
      .expect(200)
      .expect({ success: true, data });
    expect(service.findBySlug).not.toHaveBeenCalled();
  });

  it('returns an empty array for an empty published catalogue', async () => {
    service.listSitemap.mockResolvedValue([]);
    await request(app.getHttpServer())
      .get('/v1/restaurants/sitemap')
      .expect(200)
      .expect({ success: true, data: [] });
  });

  it('reports failures instead of returning an empty successful sitemap', async () => {
    service.listSitemap.mockRejectedValue(new Error('Database unavailable'));
    await request(app.getHttpServer())
      .get('/v1/restaurants/sitemap')
      .expect(500);
  });

  it('serves combined restaurant extras anonymously by slug', async () => {
    const data = { tags: [], amenities: [], categories: [] };
    service.findExtrasBySlug.mockResolvedValue(data);
    await request(app.getHttpServer())
      .get('/v1/restaurants/quan-thu/extras')
      .expect(200)
      .expect({ success: true, data });
    expect(service.findExtrasBySlug).toHaveBeenCalledWith('quan-thu');
    expect(service.findBySlug).not.toHaveBeenCalled();
  });

  it('returns 404 for absent or unpublished restaurant extras', async () => {
    service.findExtrasBySlug.mockRejectedValue(new NotFoundException());
    await request(app.getHttpServer())
      .get('/v1/restaurants/missing/extras')
      .expect(404);
  });
});
