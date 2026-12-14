import { Body, Controller, Get, Patch } from '@nestjs/common';
import { IsInt, Max, Min } from 'class-validator';
import { Roles } from '../common/decorators';
import { Role } from '../common/roles';
import { SecurityPolicy, SecurityService } from './security.service';

class UpdateSecuritySettingsDto implements SecurityPolicy {
  @IsInt() @Min(5) @Max(240) inactivityTimeoutMinutes: number;
  @IsInt() @Min(3) @Max(20) failedLoginLimit: number;
  @IsInt() @Min(1) @Max(1440) lockoutDurationMinutes: number;
  @IsInt() @Min(1) @Max(20) maxBrowserSessions: number;
  @IsInt() @Min(12) @Max(64) minimumPasswordLength: number;
}

@Controller('security-settings')
@Roles(Role.Admin)
export class SecurityController {
  constructor(private security: SecurityService) {}

  @Get()
  getSettings() {
    return this.security.getSettings();
  }

  @Patch()
  updateSettings(@Body() settings: UpdateSecuritySettingsDto) {
    return this.security.updateSettings(settings);
  }
}
