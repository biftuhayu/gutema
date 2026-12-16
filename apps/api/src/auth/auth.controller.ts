import { BadRequestException, Body, Controller, Get, HttpCode, Patch, Post, Req, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { IsEmail, IsOptional, IsString, Length, MaxLength, MinLength as MinLengthValidator } from 'class-validator';
import type { Response } from 'express';
import { AllowPasswordChange, Public } from '../common/decorators';
import { getImageMimeType } from '../common/image.util';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { SecurityService } from '../security/security.service';
import { SecurityAuditService } from '../security/security-audit.service';

class LoginDto {
  @IsEmail() email: string;
  @IsString() password: string;
  @IsOptional() @IsString() @MinLengthValidator(1) @MaxLength(2048) captchaToken?: string;
  @IsOptional() @IsString() @Length(5, 5) captchaCode?: string;
}

class UpdateProfileDto {
  @IsEmail() email: string;
  @IsString() @MinLengthValidator(2) name: string;
  @IsOptional() @IsString() @MinLengthValidator(8) password?: string;
}

class VerifyPasswordDto {
  @IsString() @MinLengthValidator(1) password: string;
}

class ChangePasswordDto {
  @IsString() @MinLengthValidator(1) newPassword: string;
  @IsString() @MinLengthValidator(1) confirmPassword: string;
}

class MfaChallengeDto {
  @IsString() @MinLengthValidator(20) @MaxLength(2048) challengeToken: string;
}

class MfaLoginDto extends MfaChallengeDto {
  @IsString() @MinLengthValidator(6) @MaxLength(64) code: string;
}

class MfaCodeDto {
  @IsString() @MinLengthValidator(6) @MaxLength(64) code: string;
}

class MfaEnrollmentDto {
  @IsString() @MinLengthValidator(1) password: string;
}

class MfaDisableDto extends MfaEnrollmentDto {
  @IsString() @MinLengthValidator(6) @MaxLength(64) code: string;
}

@Controller('auth')
export class AuthController {
  constructor(
    private auth: AuthService,
    private users: UsersService,
    private security: SecurityService,
    private audit: SecurityAuditService,
  ) {}

  @Public() @Post('login') @HttpCode(200)
  login(@Body() dto: LoginDto, @Req() req: any) {
    return this.auth.login(
      dto.email,
      dto.password,
      this.sourceIp(req),
      dto.captchaToken,
      dto.captchaCode,
    );
  }

  @Public() @Get('login-captcha')
  loginCaptcha() {
    return this.auth.createLoginCaptcha();
  }

  @Public() @Post('login/mfa') @HttpCode(200)
  loginMfa(@Body() dto: MfaLoginDto, @Req() req: any) {
    return this.auth.completeMfaLogin(
      dto.challengeToken,
      dto.code,
      this.sourceIp(req),
    );
  }

  @Public() @Post('login/mfa-setup') @HttpCode(200)
  loginMfaSetup(@Body() dto: MfaChallengeDto) {
    return this.auth.getMfaSetup(dto.challengeToken);
  }

  @Public() @Post('login/mfa-setup/confirm') @HttpCode(200)
  loginMfaSetupConfirm(@Body() dto: MfaLoginDto, @Req() req: any) {
    return this.auth.completeMfaSetup(
      dto.challengeToken,
      dto.code,
      this.sourceIp(req),
    );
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
    await this.audit.record('auth.logout', {
      actorUserId: req.user.id,
      targetUserId: req.user.id,
      ipAddress: this.sourceIp(req),
      sessionId: req.user.sessionId,
    });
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

  @Post('me/mfa/enroll')
  async enrollMfa(@Req() req: any, @Body() dto: MfaEnrollmentDto) {
    const setup = await this.auth.enrollCurrentUser(
      req.user.id,
      req.user.email,
      dto.password,
      this.sourceIp(req),
    );
    await this.audit.record('auth.mfa_enrollment_started', {
      actorUserId: req.user.id,
      targetUserId: req.user.id,
      ipAddress: this.sourceIp(req),
    });
    return setup;
  }

  @Post('me/mfa/confirm')
  async confirmMfa(@Req() req: any, @Body() dto: MfaCodeDto) {
    const result = await this.auth.confirmCurrentUserMfa(
      req.user.id,
      dto.code,
      this.sourceIp(req),
    );
    await this.audit.record('auth.mfa_enrolled', {
      actorUserId: req.user.id,
      targetUserId: req.user.id,
      ipAddress: this.sourceIp(req),
    });
    return result;
  }

  @Post('me/mfa/disable')
  async disableMfa(@Req() req: any, @Body() dto: MfaDisableDto) {
    const result = await this.auth.disableCurrentUserMfa(
      req.user.id,
      req.user.email,
      dto.password,
      dto.code,
      this.sourceIp(req),
    );
    await this.audit.record('auth.mfa_disabled', {
      actorUserId: req.user.id,
      targetUserId: req.user.id,
      ipAddress: this.sourceIp(req),
    });
    return result;
  }

  @Post('me/change-password')
  @HttpCode(200)
  @AllowPasswordChange()
  changePassword(@Req() req: any, @Body() dto: ChangePasswordDto) {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('New password and confirmation do not match.');
    }
    return this.users.changePassword(
      req.user.id,
      dto.newPassword,
      req.user.sessionId,
    );
  }

  @Get('password-policy')
  @AllowPasswordChange()
  passwordPolicy() {
    return this.security.getPasswordPolicy();
  }

  @Patch('me')
  updateMe(@Req() req: any, @Body() dto: UpdateProfileDto) {
    return this.users.update(
      req.user.id,
      dto,
      false,
      req.user.id,
      req.user.sessionId,
    );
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

  private sourceIp(req: any): string {
    return req.ip || req.socket?.remoteAddress || 'unknown';
  }
}
