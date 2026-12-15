import {
  StandardSchemaValidationPipe,
  type INestApplication,
} from '@nestjs/common';
import { AuthenticationModule, TokenService } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { Test } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { JwtAuthProvider } from '../src/auth/jwt-auth.provider.js';
import { UsersModule } from '../src/users/users.module.js';
import { UsersRepository } from '../src/users/users.repository.js';
import { FeedbacksModule } from '../src/feedbacks/feedbacks.module.js';
import { FeedbacksRepository } from '../src/feedbacks/feedbacks.repository.js';
import { RateLimitModule } from '../src/rate-limit/rate-limit.module.js';
import { ResponseEnvelopeInterceptor } from '../src/common/response/response-envelope.interceptor.js';

const adminId = 'd51e62ef-6967-493e-b0af-a92ad08805d7';
const userId = 'd51e62ef-6967-493e-b0af-a92ad08805d8';
const feedbackId = 'd51e62ef-6967-493e-b0af-a92ad08805d9';
const record = {
  id: feedbackId,
  content: 'Góp ý về giao diện website',
  contact: null,
  status: 'new',
  createdAt: new Date(),
};

describe('Feedbacks API', () => {
  let app: INestApplication<App>;
  let admin: string;
  let user: string;
  const repository = {
    create: vi.fn(),
    list: vi.fn(),
    findById: vi.fn(),
    updateStatus: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    repository.create.mockResolvedValue({
      id: feedbackId,
      createdAt: record.createdAt,
    });
    repository.list.mockResolvedValue({ items: [record], total: 1 });
    repository.findById.mockResolvedValue(record);
    repository.updateStatus.mockImplementation(async (id, status) => ({
      id,
      status,
      updatedAt: new Date(),
    }));
    const module = await Test.createTestingModule({
      imports: [
        AuthenticationModule.forRoot({
          accessToken: {
            key: 'visaigon-feedback-tests-with-at-least-32-bytes',
            ttl: '7d',
          },
          refreshToken: false,
        }),
        AuthorizationModule.forRoot(),
        UsersModule,
        FeedbacksModule,
        RateLimitModule,
      ],
      providers: [JwtAuthProvider],
    })
      .overrideProvider(UsersRepository)
      .useValue({
        findById: (id: string) =>
          [adminId, userId].includes(id)
            ? { id, role: id === adminId ? 'admin' : 'user' }
            : null,
      })
      .overrideProvider(FeedbacksRepository)
      .useValue(repository)
      .compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('v1');
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    app.useGlobalInterceptors(new ResponseEnvelopeInterceptor(module.get(Reflector)));
    await app.init();
    const tokens = app.get(TokenService);
    admin = (await tokens.issue(adminId)).accessToken;
    user = (await tokens.issue(userId)).accessToken;
  });
  afterEach(async () => {
    await app?.close();
  });

  it('accepts guests without contact and normalizes blank contact to null', async () => {
    for (const contact of [undefined, '   ']) {
      const response = await request(app.getHttpServer())
        .post('/v1/feedbacks')
        .send({ content: `  ${record.content}  `, contact, pageUrl: '/search' })
        .expect(201);
      expect(response.body).toMatchObject({
        success: true,
        data: { id: feedbackId },
      });
      expect(repository.create).toHaveBeenLastCalledWith({
        content: record.content,
        contact: null,
        pageUrl: '/search',
        userId: null,
      });
    }
  });

  it('accepts free text contact including email and phone, and derives user from cookie', async () => {
    for (const contact of [
      'a@example.com',
      '0901 234 567',
      'Zalo: 0901 234 567',
    ]) {
      await request(app.getHttpServer())
        .post('/v1/feedbacks')
        .set('Cookie', `adt_access_token=${user}`)
        .send({ content: record.content, contact: ` ${contact} ` })
        .expect(201);
      expect(repository.create).toHaveBeenLastCalledWith({
        content: record.content,
        contact,
        userId,
      });
    }
  });

  it('rejects invalid content, contact, forged ownership and non-path URLs', async () => {
    const invalid = [
      { content: 'short' },
      { content: ' '.repeat(10) },
      { content: 'a'.repeat(5001) },
      { content: record.content, contact: 'a'.repeat(256) },
      { content: record.content, userId: adminId },
    ];
    for (const body of invalid)
      await request(app.getHttpServer())
        .post('/v1/feedbacks')
        .send(body)
        .expect(400);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('rejects forged status and query-bearing page URL', async () => {
    for (const extra of [
      { status: 'resolved' },
      { pageUrl: '/search?token=secret' },
      { pageUrl: '//example.com' },
      { pageUrl: 'https://example.com' },
    ])
      await request(app.getHttpServer())
        .post('/v1/feedbacks')
        .send({ content: record.content, ...extra })
        .expect(400);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('rejects invalid tokens instead of recording forged users', async () => {
    await request(app.getHttpServer())
      .post('/v1/feedbacks')
      .set('Authorization', 'Bearer invalid')
      .send({ content: record.content })
      .expect(401);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('denies guests and ordinary users on every admin endpoint', async () => {
    for (const token of [null, user]) {
      for (const [method, path] of [
        ['get', '/v1/admin/feedbacks'],
        ['get', `/v1/admin/feedbacks/${feedbackId}`],
        ['patch', `/v1/admin/feedbacks/${feedbackId}/status`],
      ] as const) {
        const call = request(app.getHttpServer())[method](path);
        if (token) call.set('Authorization', `Bearer ${token}`);
        await call
          .send(method === 'patch' ? { status: 'resolved' } : undefined)
          .expect(token ? 403 : 401);
      }
    }
    expect(repository.list).not.toHaveBeenCalled();
    expect(repository.findById).not.toHaveBeenCalled();
    expect(repository.updateStatus).not.toHaveBeenCalled();
  });

  it('allows admin pagination, detail and reopening a feedback', async () => {
    const auth = { Authorization: `Bearer ${admin}` };
    const list = await request(app.getHttpServer())
      .get('/v1/admin/feedbacks?page=2&limit=10&status=new&search=0901')
      .set(auth)
      .expect(200);
    expect(repository.list).toHaveBeenCalledWith({
      page: 2,
      limit: 10,
      status: 'new',
      search: '0901',
    });
    expect(list.body.data.meta).toMatchObject({
      page: 2,
      total: 1,
      totalPages: 1,
    });
    await request(app.getHttpServer())
      .get(`/v1/admin/feedbacks/${feedbackId}`)
      .set(auth)
      .expect(200);
    for (const status of ['resolved', 'new'])
      await request(app.getHttpServer())
        .patch(`/v1/admin/feedbacks/${feedbackId}/status`)
        .set(auth)
        .send({ status })
        .expect(200);
    await request(app.getHttpServer())
      .patch(`/v1/admin/feedbacks/${feedbackId}/status`)
      .set(auth)
      .send({ status: 'invalid' })
      .expect(400);
    repository.findById.mockResolvedValue(null);
    repository.updateStatus.mockResolvedValue(null);
    await request(app.getHttpServer())
      .get(`/v1/admin/feedbacks/${feedbackId}`)
      .set(auth)
      .expect(404);
    await request(app.getHttpServer())
      .patch(`/v1/admin/feedbacks/${feedbackId}/status`)
      .set(auth)
      .send({ status: 'resolved' })
      .expect(404);
  });

  it('limits the same IP to five submissions even when the account changes', async () => {
    for (let i = 0; i < 5; i++)
      await request(app.getHttpServer())
        .post('/v1/feedbacks')
        .send({ content: record.content })
        .expect(201);
    await request(app.getHttpServer())
      .post('/v1/feedbacks')
      .set('Authorization', `Bearer ${user}`)
      .send({ content: record.content })
      .expect(429);
    expect(repository.create).toHaveBeenCalledTimes(5);
  });
});
