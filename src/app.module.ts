import { Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { DrizzleModule } from '@nestjs/drizzle';
import { createObserveModule } from '@nestjs/observe';
import { StorageModule } from '@nestjs/storage';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './db/schema.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { RestaurantImagesModule } from './restaurant-images/restaurant-images.module.js';
import { createStorageOptions } from './storage/storage.config.js';
import { AuthModule } from './auth/auth.module.js';
import { RestaurantsModule } from './restaurants/restaurants.module.js';
import { UsersModule } from './users/users.module.js';
import { ReviewsModule } from './reviews/reviews.module.js';
import { FeedbacksModule } from './feedbacks/feedbacks.module.js';
import { FavouritesModule } from './favourites/favourites.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { TagsModule } from './catalog/catalog.module.js';
import { RateLimitModule } from './rate-limit/rate-limit.module.js';
import { ResponseEnvelopeInterceptor } from './common/response/response-envelope.interceptor.js';
import { ApiExceptionFilter } from './common/response/api-exception.filter.js';
import { parseTokenTtlMs } from './auth/token-ttl.js';
import { AdminRestaurantsModule } from './admin-restaurants/admin-restaurants.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '.env.local'],
    }),
    DrizzleModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        drizzle,
        connection: config.getOrThrow<string>('DATABASE_URL'),
        schema,
      }),
    }),
    AuthenticationModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const accessTokenTtl = parseTokenTtlMs(
          config.getOrThrow<string>('ACCESS_TOKEN_TTL_MS'),
          'ACCESS_TOKEN_TTL_MS',
        );
        const refreshTokenTtl = parseTokenTtlMs(
          config.getOrThrow<string>('REFRESH_TOKEN_TTL_MS'),
          'REFRESH_TOKEN_TTL_MS',
        );

        return {
          accessToken: {
            key: config.getOrThrow<string>('JWT_SECRET'),
            ttl: accessTokenTtl,
            issuer: 'visaigon-be',
            audience: 'visaigon-fe',
          },
          refreshToken: {
            ttl: refreshTokenTtl,
            absoluteTtl: refreshTokenTtl,
          },
        };
      },
    }),
    AuthModule,
    RateLimitModule,
    AuthorizationModule.forRoot(),
    UsersModule,
    RestaurantsModule,
    ReviewsModule,
    FeedbacksModule,
    FavouritesModule,
    TagsModule,
    CategoriesModule,
    StorageModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: createStorageOptions,
    }),
    RestaurantImagesModule,
    AdminRestaurantsModule,
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'visaigon-be',
    }),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_FILTER, useClass: ApiExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: ResponseEnvelopeInterceptor },
  ],
})
export class AppModule {}
