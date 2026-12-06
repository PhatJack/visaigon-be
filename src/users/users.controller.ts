import { Body, Controller, Get, Patch } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UsersService } from './users.service.js';
import { updateProfileSchema, type UpdateProfile } from './users.schemas.js';

@Controller('users')
@Can.Anyone()
@ApiTags('Hồ sơ người dùng')
@ApiBearerAuth()
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  @ApiOperation({
    summary: 'Xem hồ sơ của tôi',
    description:
      'Trả về hồ sơ của tài khoản đang đăng nhập, không bao gồm thông tin mật khẩu.',
  })
  me() {
    return this.users.me();
  }

  @Patch('me')
  @ApiOperation({
    summary: 'Cập nhật hồ sơ của tôi',
    description:
      'Cập nhật các trường hồ sơ được cho phép của tài khoản hiện tại; không thể đổi role qua API này.',
  })
  update(@Body({ schema: updateProfileSchema }) body: UpdateProfile) {
    return this.users.updateProfile(body);
  }
}
