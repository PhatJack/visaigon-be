import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { Public } from '@nestjs/authentication';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UsersService } from './users.service.js';
import {
  adminUsersQuerySchema,
  updateUserRoleSchema,
  updateProfileSchema,
  type AdminUsersQuery,
  type UpdateUserRole,
  type UpdateProfile,
} from './users.schemas.js';
import { AdminPolicy } from '../auth/admin.policy.js';

@Controller('users')
@ApiTags('Hồ sơ người dùng')
@ApiBearerAuth()
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('admin/list')
  @Can(AdminPolicy, 'admin')
  @ApiOperation({ summary: 'Tìm kiếm danh sách người dùng cho quản trị viên' })
  listAdmin(@Query({ schema: adminUsersQuerySchema }) query: AdminUsersQuery) {
    return this.users.listAdmin(query);
  }

  @Patch('admin/:id/role')
  @Can(AdminPolicy, 'admin')
  @ApiOperation({ summary: 'Cập nhật vai trò người dùng' })
  updateRole(
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateUserRoleSchema }) body: UpdateUserRole,
  ) {
    return this.users.updateRole(id, body);
  }

  @Get('me')
  @Can.Anyone()
  @ApiOperation({
    summary: 'Xem hồ sơ của tôi',
    description:
      'Trả về hồ sơ của tài khoản đang đăng nhập, không bao gồm thông tin mật khẩu.',
  })
  me() {
    return this.users.me();
  }

  @Get('me/profile')
  @Can.Anyone()
  @ApiOperation({ summary: 'Hồ sơ của tôi cùng số quán đã lưu và đánh giá' })
  myProfile() {
    return this.users.myProfile();
  }

  @Get('profiles/:id')
  @Public()
  @ApiOperation({ summary: 'Hồ sơ công khai theo UUID để chia sẻ' })
  publicProfile(@Param('id', ParseUUIDPipe) id: string) {
    return this.users.publicProfile(id);
  }

  @Patch('me')
  @Can.Anyone()
  @ApiOperation({
    summary: 'Cập nhật hồ sơ của tôi',
    description:
      'Cập nhật các trường hồ sơ được cho phép của tài khoản hiện tại; không thể đổi role qua API này.',
  })
  update(@Body({ schema: updateProfileSchema }) body: UpdateProfile) {
    return this.users.updateProfile(body);
  }
}
