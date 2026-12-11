import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { Reflector } from '@nestjs/core';
import request from 'supertest';
import { API_PREFIX } from './common/api-prefix.js';
import { ResponseEnvelopeInterceptor } from './common/response/response-envelope.interceptor.js';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });
  });

  it('GET /v1/health returns 204 with an empty body', async () => {
    const module = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();
    const app = module.createNestApplication();
    app.setGlobalPrefix(API_PREFIX);
    app.useGlobalInterceptors(
      new ResponseEnvelopeInterceptor(app.get(Reflector)),
    );
    await app.init();

    try {
      const response = await request(app.getHttpServer())
        .get(`/${API_PREFIX}/health`)
        .expect(204);
      expect(response.text).toBe('');
    } finally {
      await app.close();
    }
  });
});
