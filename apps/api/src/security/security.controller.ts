import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Query,
  Req,
} from '@nestjs/common';
import { IsBoolean, IsInt, Max, Min } from 'class-validator';
import { Roles } from '../common/decorators';
import { Role } from '../common/roles';
import { SecurityPolicy, SecurityService } from './security.service';
import {
  SecurityAuditCategory,
  SecurityAuditService,
} from './security-audit.service';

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
  listAuditEvents(
    @Query('limit') limit?: string,
    @Query('category') categoryValue?: string,
  ) {
    const parsedLimit = limit === undefined ? 100 : Number(limit);
    if (!Number.isInteger(parsedLimit)) {
      throw new BadRequestException('Audit history limit must be a whole number.');
    }
    const categories = ['security', 'system', 'activity'] as const;
    const category = categories.find((value) => value === categoryValue);
    if (categoryValue && !category) {
      throw new BadRequestException('Audit history category is invalid.');
    }
    return this.audit.listRecent(parsedLimit, category);
  }

  @Delete('audit')
  async clearAuditCategory(@Query('category') categoryValue?: string) {
    const category = this.parseAuditCategory(categoryValue);
    const result = await this.audit.deleteCategory(category);
    return { deleted: result.affected ?? 0 };
  }

  @Delete('audit/:id')
  async deleteAuditEvent(
    @Param('id') idValue: string,
    @Query('category') categoryValue?: string,
  ) {
    const id = Number(idValue);
    if (!Number.isSafeInteger(id) || id < 1) {
      throw new BadRequestException('Audit event ID must be a positive whole number.');
    }
    const category = this.parseAuditCategory(categoryValue);
    const result = await this.audit.deleteEvent(id, category);
    if (!result.affected) throw new NotFoundException('Audit event not found in this category.');
    return { deleted: result.affected };
  }

  private parseAuditCategory(value?: string): SecurityAuditCategory {
    const categories: SecurityAuditCategory[] = ['security', 'system', 'activity'];
    const category = categories.find((item) => item === value);
    if (!category) {
      throw new BadRequestException('A valid audit history category is required.');
    }
    return category;
  }
}
