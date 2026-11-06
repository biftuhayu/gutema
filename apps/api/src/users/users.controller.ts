import { Body, Controller, Delete, ForbiddenException, Get, Param, ParseIntPipe, Patch, Post, Req } from '@nestjs/common';
import { Roles } from '../common/decorators';
import { Role } from '../common/roles';
import { CreateUserDto, UpdateUserDto } from './users.dto';
import { UsersService } from './users.service';

@Controller('users')
@Roles(Role.Admin) // user management is admin-only
export class UsersController {
  constructor(private users: UsersService) {}

  @Get() list() { return this.users.findAll(); }
  @Post() create(@Body() dto: CreateUserDto) { return this.users.create(dto); }
  @Patch(':id') update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateUserDto) {
    return this.users.update(id, dto);
  }
  @Delete(':id') remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    if (req.user.id === id) throw new ForbiddenException('You cannot delete your own account');
    return this.users.remove(id);
  }
}
