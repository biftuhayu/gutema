import { HttpException, HttpStatus, Injectable, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SecuritySession } from './security-session.entity';
import { SecuritySettings } from './security-settings.entity';

export type SecurityPolicy = Pick<
  SecuritySettings,
  'inactivityTimeoutMinutes' | 'failedLoginLimit' | 'lockoutDurationMinutes' | 'maxBrowserSessions'
>;

const DEFAULT_SETTINGS: SecuritySettings = {
  id: 1,
  inactivityTimeoutMinutes: 30,
  failedLoginLimit: 5,
  lockoutDurationMinutes: 15,
  maxBrowserSessions: 3,
};

@Injectable()
export class SecurityService implements OnModuleInit {
  constructor(
    @InjectRepository(SecuritySettings) private settingsRepo: Repository<SecuritySettings>,
    @InjectRepository(SecuritySession) private sessionsRepo: Repository<SecuritySession>,
  ) {}

  async onModuleInit() {
    const existing = await this.settingsRepo.findOne({ where: { id: 1 } });
    if (!existing) await this.settingsRepo.save(DEFAULT_SETTINGS);
  }

  async getSettings() {
    const settings = await this.settingsRepo.findOne({ where: { id: 1 } });
    if (!settings) throw new Error('Security settings have not been initialized.');
    return settings;
  }

  async updateSettings(updates: Partial<SecurityPolicy>) {
    const settings = await this.getSettings();
    Object.assign(settings, updates);
    return this.settingsRepo.save(settings);
  }

  async getSessionPolicy() {
    const { inactivityTimeoutMinutes } = await this.getSettings();
    return { inactivityTimeoutMinutes };
  }

  async createSession(id: string, userId: number, expiresAt: Date) {
    await this.sessionsRepo.manager.transaction(async (manager) => {
      const settings = await manager.findOne(SecuritySettings, {
        where: { id: 1 },
        lock: { mode: 'pessimistic_write' },
      });
      if (!settings) throw new Error('Security settings have not been initialized.');
      const now = new Date();
      const inactiveBefore = new Date(now.getTime() - settings.inactivityTimeoutMinutes * 60_000);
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
}
