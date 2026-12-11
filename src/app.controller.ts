import { Controller, Get, HttpCode, HttpStatus } from '@nestjs/common';
import { AppService } from './app.service.js';
import { Public } from '@nestjs/authentication';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipResponseEnvelope } from './common/response/response-envelope.interceptor.js';

@Public()
@Controller()
@ApiTags('Ứng dụng')
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('health')
  @HttpCode(HttpStatus.NO_CONTENT)
  @SkipResponseEnvelope()
  @ApiOperation({
    summary: 'Kiểm tra ứng dụng cho cron',
    description: 'Trả HTTP 204 không có body, không truy vấn database.',
  })
  health(): void {}

  @Get()
  @ApiOperation({
    summary: 'Kiểm tra API',
    description: 'Trả về thông điệp xác nhận API đang hoạt động.',
  })
  getHello(): string {
    return this.appService.getHello();
  }
}
