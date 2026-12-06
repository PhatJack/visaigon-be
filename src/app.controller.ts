import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';
import { Public } from '@nestjs/authentication';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@Public()
@Controller()
@ApiTags('Ứng dụng')
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({
    summary: 'Kiểm tra API',
    description: 'Trả về thông điệp xác nhận API đang hoạt động.',
  })
  getHello(): string {
    return this.appService.getHello();
  }
}
