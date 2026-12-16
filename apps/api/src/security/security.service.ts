import { HttpException, HttpStatus, Injectable, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { createHmac } from 'node:crypto';
import { LessThan, Repository } from 'typeorm';
import { LoginRateLimit } from './login-rate-limit.entity';
import { SecuritySession } from './security-session.entity';
import { SecuritySettings } from './security-settings.entity';

export type SecurityPolicy = Pick<
  SecuritySettings,
  | 'inactivityTimeoutMinutes'
  | 'failedLoginLimit'
  | 'permanentLockoutLimit'
  | 'lockoutDurationMinutes'
  | 'maxBrowserSessions'
  | 'minimumPasswordLength'
  | 'passwordHistoryCount'
  | 'passwordRequiresUppercase'
  | 'passwordRequiresLowercase'
  | 'passwordRequiresNumber'
  | 'passwordRequiresSymbol'
  | 'signInRateLimitAttempts'
  | 'signInRateLimitWindowMinutes'
  | 'requireMfaForAdmins'
>;

const DEFAULT_SETTINGS: SecuritySettings = {
  id: 1,
  inactivityTimeoutMinutes: 30,
  failedLoginLimit: 5,
  permanentLockoutLimit: 5,
  lockoutDurationMinutes: 15,
  maxBrowserSessions: 3,
  minimumPasswordLength: 12,
  passwordHistoryCount: 5,
  passwordRequiresUppercase: true,
  passwordRequiresLowercase: true,
  passwordRequiresNumber: true,
  passwordRequiresSymbol: true,
  signInRateLimitAttempts: 20,
  signInRateLimitWindowMinutes: 15,
  requireMfaForAdmins: false,
};

const normalizeInactivityTimeout = (value: number) =>
  Number.isFinite(value) && value >= 5 && value <= 240 ? value : DEFAULT_SETTINGS.inactivityTimeoutMinutes;

@Injectable()
export class SecurityService implements OnModuleInit {
  constructor(
    @InjectRepository(SecuritySettings) private settingsRepo: Repository<SecuritySettings>,
    @InjectRepository(SecuritySession) private sessionsRepo: Repository<SecuritySession>,
    @InjectRepository(LoginRateLimit) private rateLimitsRepo: Repository<LoginRateLimit>,
    private config: ConfigService,
  ) {}

  async onModuleInit() {
    const existing = await this.settingsRepo.findOne({ where: { id: 1 } });
    if (!existing) await this.settingsRepo.save(DEFAULT_SETTINGS);
  }

  async getSettings() {
    const settings = await this.settingsRepo.findOne({ where: { id: 1 } });
    if (!settings) throw new Error('Security settings have not been initialized.');
    settings.inactivityTimeoutMinutes = normalizeInactivityTimeout(settings.inactivityTimeoutMinutes);
    return settings;
  }

  async updateSettings(updates: Partial<SecurityPolicy>) {
    const settings = await this.getSettings();
    Object.assign(settings, updates, {
      inactivityTimeoutMinutes: normalizeInactivityTimeout(updates.inactivityTimeoutMinutes ?? settings.inactivityTimeoutMinutes),
    });
    return this.settingsRepo.save(settings);
  }

  async getSessionPolicy() {
    const { inactivityTimeoutMinutes } = await this.getSettings();
    return { inactivityTimeoutMinutes };
  }

  async getPasswordPolicy() {
    const {
      minimumPasswordLength,
      passwordRequiresUppercase,
      passwordRequiresLowercase,
      passwordRequiresNumber,
      passwordRequiresSymbol,
    } = await this.getSettings();
    return {
      minimumPasswordLength,
      passwordRequiresUppercase,
      passwordRequiresLowercase,
      passwordRequiresNumber,
      passwordRequiresSymbol,
    };
  }

  async assertSignInAllowed(ipAddress: string) {
    const settings = await this.getSettings();
    const ipHash = this.hashIp(ipAddress);
    const row = await this.rateLimitsRepo.findOne({ where: { ipHash } });
    const windowMs = settings.signInRateLimitWindowMinutes * 60_000;
    const cutoff = new Date(Date.now() - windowMs);
    await this.rateLimitsRepo.delete({
      windowStartedAt: LessThan(new Date(Date.now() - 24 * 60 * 60_000)),
    });
    if (
      row &&
      row.windowStartedAt.getTime() > cutoff.getTime() &&
      row.attempts >= settings.signInRateLimitAttempts
    ) {
      throw new HttpException(
        'Too many sign-in attempts from this network. Try again after the rate-limit window.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  async recordSignInFailure(ipAddress: string) {
    const settings = await this.getSettings();
    const now = new Date();
    const cutoff = new Date(
      now.getTime() - settings.signInRateLimitWindowMinutes * 60_000,
    );
    const ipHash = this.hashIp(ipAddress);
    await this.rateLimitsRepo.query(
      'INSERT INTO `login_rate_limits` (`ipHash`, `windowStartedAt`, `attempts`) VALUES (?, ?, 1) ON DUPLICATE KEY UPDATE `attempts` = IF(`windowStartedAt` <= ?, 1, `attempts` + 1), `windowStartedAt` = IF(`windowStartedAt` <= ?, VALUES(`windowStartedAt`), `windowStartedAt`)',
      [ipHash, now, cutoff, cutoff],
    );
    const row = await this.rateLimitsRepo.findOne({ where: { ipHash } });
    if (!row) throw new Error('Sign-in rate-limit record was not saved.');
    return row.attempts >= settings.signInRateLimitAttempts;
  }

  hashIp(ipAddress: string) {
    return createHmac('sha256', this.config.getOrThrow<string>('JWT_SECRET'))
      .update(ipAddress)
      .digest('hex');
  }

  async createSession(id: string, userId: number, expiresAt: Date) {
    await this.sessionsRepo.manager.transaction(async (manager) => {
      const settings = await manager.findOne(SecuritySettings, {
        where: { id: 1 },
        lock: { mode: 'pessimistic_write' },
      });
      if (!settings) throw new Error('Security settings have not been initialized.');
      const inactivityTimeoutMinutes = normalizeInactivityTimeout(settings.inactivityTimeoutMinutes);
      const now = new Date();
      const inactiveBefore = new Date(now.getTime() - inactivityTimeoutMinutes * 60_000);
      await manager
        .createQueryBuilder()
        .delete()
        .from(SecuritySession)
        .where('userId = :userId AND (expiresAt <= :now OR lastActivityAt <= :inactiveBefore)', {
          userId,
          now,
          inactiveBefore,
        })
        .execute();
      const activeCount = await manager.count(SecuritySession, { where: { userId } });
      if (activeCount >= settings.maxBrowserSessions) {
        throw new HttpException(
          'The maximum number of active browser sessions has been reached.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      await manager.save(SecuritySession, { id, userId, lastActivityAt: now, expiresAt });
    });
  }

  async validateSession(id: string | undefined, userId: number) {
    if (!id) throw new UnauthorizedException();
    const session = await this.sessionsRepo.findOne({ where: { id, userId } });
    const settings = await this.getSettings();
    const now = new Date();
    if (
      !session ||
      session.expiresAt <= now ||
      session.lastActivityAt.getTime() <= now.getTime() - settings.inactivityTimeoutMinutes * 60_000
    ) {
      if (session) await this.sessionsRepo.delete({ id });
      throw new UnauthorizedException();
    }
    session.lastActivityAt = now;
    await this.sessionsRepo.save(session);
  }

  revokeSession(id: string | undefined, userId: number) {
    if (!id) return Promise.resolve();
    return this.sessionsRepo.delete({ id, userId }).then(() => undefined);
  }

  revokeUserSessions(userId: number, exceptSessionId?: string) {
    const query = this.sessionsRepo
      .createQueryBuilder()
      .delete()
      .from(SecuritySession)
      .where('userId = :userId', { userId });
    if (exceptSessionId) {
      query.andWhere('id != :exceptSessionId', { exceptSessionId });
    }
    return query.execute().then(() => undefined);
  }
}
