import { BadRequestException, Body, Controller, Get, HttpCode, Patch, Post, Req, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';
import type { Response } from 'express';
import { Public } from '../common/decorators';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

class LoginDto {
  @IsEmail() email: string;
  @IsString() password: string;
}

class UpdateProfileDto {
  @IsEmail() email: string;
  @IsString() @MinLength(2) name: string;
  @IsOptional() @IsString() @MinLength(8) password?: string;
}

function getImageMimeType(buffer: Buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  throw new BadRequestException('Upload a JPEG, PNG, or WebP image');
}

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService, private users: UsersService) {}

  @Public() @Post('login') @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto.email, dto.password);
  }

  @Get('me') me(@Req() req: any) {
    return req.user;
  }

  @Patch('me')
  updateMe(@Req() req: any, @Body() dto: UpdateProfileDto) {
    return this.users.update(req.user.id, dto);
  }

  @Post('me/photo')
  @UseInterceptors(FileInterceptor('photo', { limits: { fileSize: 5 * 1024 * 1024 } }))
  async uploadProfilePhoto(@Req() req: any, @UploadedFile() file?: { buffer: Buffer }) {
    if (!file) throw new BadRequestException('Choose a photo to upload');
    const mimeType = getImageMimeType(file.buffer);
    await this.users.updateProfilePhoto(req.user.id, file.buffer, mimeType);
    return { ok: true };
  }

  @Get('me/photo')
  async getProfilePhoto(@Req() req: any, @Res() res: Response) {
    const photo = await this.users.getProfilePhoto(req.user.id);
    if (!photo) return res.status(404).send();
    return res.set({ 'Content-Type': photo.mimeType, 'Cache-Control': 'private, no-store' }).send(photo.data);
  }
}
