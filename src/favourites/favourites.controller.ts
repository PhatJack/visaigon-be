import {
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { Public } from '@nestjs/authentication';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FavouritesService } from './favourites.service.js';

@Controller('users/me/favourites')
@Can.Anyone()
@ApiTags('Yêu thích')
@ApiBearerAuth()
export class FavouritesController {
  constructor(private readonly favourites: FavouritesService) {}

  @Get()
  @ApiOperation({
    summary: 'Lấy danh sách nhà hàng yêu thích',
    description: 'Trả về danh sách yêu thích của tài khoản đang đăng nhập.',
  })
  list() {
    return this.favourites.list();
  }

  @Get(':restaurantId')
  @ApiOperation({
    summary: 'Kiểm tra trạng thái yêu thích của một nhà hàng',
    description:
      'Trả về isFavourite theo nhà hàng và tài khoản đang đăng nhập.',
  })
  status(@Param('restaurantId', ParseUUIDPipe) restaurantId: string) {
    return this.favourites.status(restaurantId);
  }

  @Post(':restaurantId')
  @ApiOperation({
    summary: 'Thêm nhà hàng vào yêu thích',
    description:
      'Thêm nhà hàng theo UUID vào danh sách yêu thích của tài khoản hiện tại.',
  })
  add(@Param('restaurantId', ParseUUIDPipe) restaurantId: string) {
    return this.favourites.add(restaurantId);
  }

  @Delete(':restaurantId')
  @ApiOperation({
    summary: 'Xóa nhà hàng khỏi yêu thích',
    description:
      'Gỡ nhà hàng theo UUID khỏi danh sách yêu thích của tài khoản hiện tại.',
  })
  remove(@Param('restaurantId', ParseUUIDPipe) restaurantId: string) {
    return this.favourites.remove(restaurantId);
  }
}

@Controller('users/profiles/:userId/favourites')
@ApiTags('Yêu thích')
export class PublicFavouritesController {
  constructor(private readonly favourites: FavouritesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Quán đã lưu công khai của một người dùng' })
  list(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.favourites.listByUser(userId);
  }
}
