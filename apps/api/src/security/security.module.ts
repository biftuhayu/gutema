import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SecurityController } from './security.controller';
import { SecuritySession } from './security-session.entity';
import { SecuritySettings } from './security-settings.entity';
import { SecurityService } from './security.service';
import { LoginRateLimit } from './login-rate-limit.entity';
import { SecurityAuditEvent } from './security-audit-event.entity';
import { SecurityAuditService } from './security-audit.service';
import { AuthChallenge } from './auth-challenge.entity';
import { MfaService } from './mfa.service';
import { User } from '../users/user.entity';
import { SecretVault } from '../common/secret-vault';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SecuritySettings,
      SecuritySession,
      LoginRateLimit,
      SecurityAuditEvent,
      AuthChallenge,
      User,
    ]),
  ],
  controllers: [SecurityController],
  providers: [SecurityService, SecurityAuditService, MfaService, SecretVault],
  exports: [SecurityService, SecurityAuditService, MfaService],
})
export class SecurityModule {}
