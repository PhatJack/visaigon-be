import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';

@Injectable()
export class ImageUploadGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const expectedToken = this.config.get<string>('IMAGE_UPLOAD_TOKEN');
    const request = context.switchToHttp().getRequest<Request>();
    const providedToken = request.header('x-image-upload-token');

    if (!expectedToken || !providedToken) {
      throw new UnauthorizedException('Image upload is not authorized');
    }

    if (
      typeof request.params.restaurantId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        request.params.restaurantId,
      )
    ) {
      throw new BadRequestException('Invalid restaurant id');
    }

    const expectedHash = createHash('sha256').update(expectedToken).digest();
    const providedHash = createHash('sha256').update(providedToken).digest();

    if (!timingSafeEqual(expectedHash, providedHash)) {
      throw new UnauthorizedException('Image upload is not authorized');
    }

    return true;
  }
}
