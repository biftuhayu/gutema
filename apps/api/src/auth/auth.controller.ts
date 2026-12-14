import { BadRequestException, Body, Controller, Get, HttpCode, Patch, Post, Req, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';
import type { Response } from 'express';
import { AllowPasswordChange, Public } from '../common/decorators';
import { getImageMimeType } from '../common/image.util';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { SecurityService } from '../security/security.service';

class LoginDto {
  @IsEmail() email: string;
  @IsString() password: string;
}

class UpdateProfileDto {
  @IsEmail() email: string;
  @IsString() @MinLength(2) name: string;
  @IsOptional() @IsString() @MinLength(8) password?: string;
}

class VerifyPasswordDto {
  @IsString() @MinLength(1) password: string;
}

class ChangePasswordDto {
  @IsString() @MinLength(12) newPassword: string;
  @IsString() @MinLength(12) confirmPassword: string;
}

@Controller('auth')
export class AuthController {
  constructor(
    private auth: AuthService,
    private users: UsersService,
    private security: SecurityService,
  ) {}

  @Public() @Post('login') @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto.email, dto.password);
  }

  @Get('me') me(@Req() req: any) {
    return req.user;
  }

  @Get('session-policy')
  sessionPolicy() {
    return this.security.getSessionPolicy();
  }

  @Post('logout')
  async logout(@Req() req: any) {
    await this.security.revokeSession(req.user.sessionId, req.user.id);
    return { ok: true };
  }

  @Post('session/activity')
  activity() {
    return { ok: true };
  }

  @Post('me/verify-password')
  @HttpCode(200)
  verifyPassword(@Req() req: any, @Body() dto: VerifyPasswordDto) {
    return this.auth.verifyPassword(req.user.email, dto.password);
  }

  @Post('me/change-password')
  @HttpCode(200)
  @AllowPasswordChange()
  changePassword(@Req() req: any, @Body() dto: ChangePasswordDto) {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('New password and confirmation do not match.');
    }
    return this.users.changePassword(req.user.id, dto.newPassword);
  }

  @Get('password-policy')
  @AllowPasswordChange()
  passwordPolicy() {
    return this.security.getPasswordPolicy();
  }

  @Patch('me')
  updateMe(@Req() req: any, @Body() dto: UpdateProfileDto) {
    return this.users.update(req.user.id, dto);
  }

  @Post('me/photo')
  @UseInterceptors(FileInterceptor('photo'))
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
