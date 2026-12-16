import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, Param, ParseIntPipe, Patch, Post, Req, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { Roles } from '../common/decorators';
import { getImageMimeType } from '../common/image.util';
import { Role } from '../common/roles';
import { SecurityService } from '../security/security.service';
import { CreateUserDto, UpdateUserDto } from './users.dto';
import { UsersService } from './users.service';

@Controller('users')
@Roles(Role.Admin) // user management is admin-only
export class UsersController {
  constructor(private users: UsersService, private security: SecurityService) {}

  @Get() list() { return this.users.findAll(); }
  @Get(':id/photo') @Roles(Role.Admin, Role.Operator)
  async getProfilePhoto(@Param('id', ParseIntPipe) id: number, @Res() res: Response) {
    const photo = await this.users.getProfilePhoto(id);
    if (!photo) return res.status(404).send();
    return res.set({ 'Content-Type': photo.mimeType, 'Cache-Control': 'private, no-store' }).send(photo.data);
  }

  @Post(':id/photo')
  @UseInterceptors(FileInterceptor('photo'))
  async updateProfilePhoto(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file?: { buffer: Buffer },
  ) {
    if (!file || file.buffer.length === 0) throw new BadRequestException('Choose a photo to upload');
    const mimeType = getImageMimeType(file.buffer);
    await this.users.updateProfilePhoto(id, file.buffer, mimeType);
    return { ok: true };
  }

  @Post()
  @UseInterceptors(FileInterceptor('photo'))
  create(
    @Body() dto: CreateUserDto,
    @Req() req: any,
    @UploadedFile() file?: { buffer: Buffer },
  ) {
    if (file && file.buffer.length === 0) throw new BadRequestException('Upload a non-empty image');
    const profilePhoto = file
      ? { data: file.buffer, mimeType: getImageMimeType(file.buffer) }
      : undefined;
    return this.users.create(dto, profilePhoto, req.user.id);
  }
  @Patch(':id') async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
    @Req() req: any,
  ) {
    const updated = await this.users.update(
      id,
      dto,
      Boolean(dto.password),
      req.user.id,
    );
    return updated;
  }
  @Delete(':id') remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    if (req.user.id === id) throw new ForbiddenException('You cannot delete your own account');
    return this.users.remove(id, req.user.id);
  }
}
