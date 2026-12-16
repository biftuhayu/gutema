import { BadRequestException, Body, Controller, Get, Patch, Query, Req } from '@nestjs/common';
import { IsBoolean, IsInt, Max, Min } from 'class-validator';
import { Roles } from '../common/decorators';
import { Role } from '../common/roles';
import { SecurityPolicy, SecurityService } from './security.service';
import { SecurityAuditService } from './security-audit.service';

class UpdateSecuritySettingsDto implements SecurityPolicy {
  @IsInt() @Min(5) @Max(240) inactivityTimeoutMinutes: number;
  @IsInt() @Min(2) @Max(20) failedLoginLimit: number;
  @IsInt() @Min(2) @Max(30) permanentLockoutLimit: number;
  @IsInt() @Min(1) @Max(1440) lockoutDurationMinutes: number;
  @IsInt() @Min(1) @Max(20) maxBrowserSessions: number;
  @IsInt() @Min(12) @Max(64) minimumPasswordLength: number;
  @IsInt() @Min(1) @Max(20) passwordHistoryCount: number;
  @IsBoolean() passwordRequiresUppercase: boolean;
  @IsBoolean() passwordRequiresLowercase: boolean;
  @IsBoolean() passwordRequiresNumber: boolean;
  @IsBoolean() passwordRequiresSymbol: boolean;
  @IsInt() @Min(5) @Max(100) signInRateLimitAttempts: number;
  @IsInt() @Min(1) @Max(1440) signInRateLimitWindowMinutes: number;
  @IsBoolean() requireMfaForAdmins: boolean;
}

@Controller('security-settings')
@Roles(Role.Admin)
export class SecurityController {
  constructor(
    private security: SecurityService,
    private audit: SecurityAuditService,
  ) {}

  @Get()
  getSettings() {
    return this.security.getSettings();
  }

  @Patch()
  async updateSettings(@Body() settings: UpdateSecuritySettingsDto, @Req() req: any) {
    const updated = await this.security.updateSettings(settings);
    await this.audit.record('security.policy_updated', {
      actorUserId: req.user.id,
      details: Object.keys(settings).join(', '),
    });
    return updated;
  }

  @Get('audit')
  listAuditEvents(@Query('limit') limit?: string) {
    const parsedLimit = limit === undefined ? 100 : Number(limit);
    if (!Number.isInteger(parsedLimit)) {
      throw new BadRequestException('Audit history limit must be a whole number.');
    }
    return this.audit.listRecent(parsedLimit);
  }
}
