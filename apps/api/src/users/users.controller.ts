import { Body, Controller, Delete, ForbiddenException, Get, Param, ParseIntPipe, Patch, Post, Req, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Roles } from '../common/decorators';
import { Role } from '../common/roles';
import { CreateUserDto, UpdateUserDto } from './users.dto';
import { UsersService } from './users.service';

@Controller('users')
@Roles(Role.Admin) // user management is admin-only
export class UsersController {
  constructor(private users: UsersService) {}

  @Get() list() { return this.users.findAll(); }
  @Get(':id/photo')
  async getProfilePhoto(@Param('id', ParseIntPipe) id: number, @Res() res: Response) {
    const photo = await this.users.getProfilePhoto(id);
    if (!photo) return res.status(404).send();
    return res.set({ 'Content-Type': photo.mimeType, 'Cache-Control': 'private, no-store' }).send(photo.data);
  }

  @Post() create(@Body() dto: CreateUserDto) { return this.users.create(dto); }
  @Patch(':id') update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateUserDto) {
    return this.users.update(id, dto);
  }
  @Delete(':id') remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    if (req.user.id === id) throw new ForbiddenException('You cannot delete your own account');
    return this.users.remove(id);
  }
}
