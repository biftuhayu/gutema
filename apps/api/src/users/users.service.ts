import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { EntityManager, Repository } from 'typeorm';
import { Role } from '../common/roles';
import { PasswordHistory } from '../security/password-history.entity';
import { SecurityAuditService } from '../security/security-audit.service';
import { SecurityService } from '../security/security.service';
import { User } from './user.entity';
import { CreateUserDto, UpdateUserDto } from './users.dto';

type FailedLoginResult = {
  failedAttempts: number;
  failedLoginLimit: number;
  lockedUntil: Date | null;
  permanentlyLocked: boolean;
};

@Injectable()
export class UsersService implements OnModuleInit {
  private log = new Logger('Users');
  constructor(
    @InjectRepository(User) private repo: Repository<User>,
    @InjectRepository(PasswordHistory) private passwordHistory: Repository<PasswordHistory>,
    private config: ConfigService,
    private security: SecurityService,
    private audit: SecurityAuditService,
  ) {}

  /** Create the first admin so there is always a way to log in. */
  async onModuleInit() {
    if ((await this.repo.count()) > 0) return;
    const email = this.config.get<string>('ADMIN_EMAIL');
    const password = this.config.get<string>('ADMIN_PASSWORD');
    if (!email || !password) return this.log.warn('No users yet and ADMIN_EMAIL / ADMIN_PASSWORD not set');
    await this.create({ email, password, name: 'Administrator', role: Role.Admin });
    this.log.log(`Seeded admin ${email}`);
  }

  findAll() {
    return this.repo.find({ order: { createdAt: 'DESC' } });
  }

  findByEmailWithHash(email: string) {
    return this.repo
      .createQueryBuilder('u')
      .addSelect(['u.passwordHash', 'u.failedLoginAttempts', 'u.lockedUntil'])
      .where('u.email = :email', { email: email.toLowerCase() })
      .getOne();
  }

  async recordFailedLogin(
    id: number,
    limit: number,
    lockoutMinutes: number,
    permanentLockoutLimit: number,
  ): Promise<FailedLoginResult | null> {
    await this.repo
      .createQueryBuilder()
      .update(User)
      .set({ failedLoginAttempts: () => 'failedLoginAttempts + 1' })
      .where('id = :id', { id })
      .execute();
    const user = await this.repo
      .createQueryBuilder('u')
      .addSelect(['u.failedLoginAttempts', 'u.lockedUntil'])
      .where('u.id = :id', { id })
      .getOne();
    if (!user) return null;

    if (user.failedLoginAttempts >= permanentLockoutLimit) {
      await this.repo.update(id, {
        active: false,
        permanentlyLocked: true,
        lockedUntil: null,
      });
      await this.security.revokeUserSessions(id);
      return {
        failedAttempts: user.failedLoginAttempts,
        failedLoginLimit: permanentLockoutLimit,
        lockedUntil: null,
        permanentlyLocked: true,
      };
    }

    let lockedUntil: Date | null = null;
    if (user.failedLoginAttempts >= limit) {
      lockedUntil = new Date(Date.now() + lockoutMinutes * 60_000);
      await this.repo.update(id, {
        lockedUntil,
      });
    }
    return {
      failedAttempts: user.failedLoginAttempts,
      failedLoginLimit: limit,
      lockedUntil,
      permanentlyLocked: false,
    };
  }

  clearFailedLoginAttempts(id: number) {
    return this.repo.update(id, { failedLoginAttempts: 0, lockedUntil: null });
  }

  clearExpiredLoginLock(id: number) {
    return this.repo.update(id, { lockedUntil: null });
  }

  async findOne(id: number) {
    const u = await this.repo.findOne({ where: { id } });
    if (!u) throw new NotFoundException('User not found');
    return u;
  }

  async create(
    dto: CreateUserDto,
    profilePhoto?: { data: Buffer; mimeType: string },
    actorUserId?: number,
  ) {
    const email = dto.email.toLowerCase();
    if (await this.repo.findOne({ where: { email } })) throw new ConflictException('Email already in use');
    await this.assertPasswordPolicy(dto.password, dto.name, email);
    const saved = await this.repo.save(
      this.repo.create({
        email,
        name: dto.name,
        role: dto.role ?? Role.Operator,
        passwordHash: await bcrypt.hash(dto.password, 10),
        profilePhoto: profilePhoto?.data ?? null,
        profilePhotoMimeType: profilePhoto?.mimeType ?? null,
      }),
    );
    await this.audit.record('user.created', {
      actorUserId,
      targetUserId: saved.id,
      details: `role=${saved.role}`,
    });
    const { passwordHash, profilePhoto: _photo, profilePhotoMimeType: _mimeType, ...safe } = saved;
    return safe;
  }

  async update(
    id: number,
    dto: UpdateUserDto,
    requirePasswordChange = false,
    actorUserId?: number,
    preserveSessionId?: string,
  ) {
    const user = await this.repo
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.id = :id', { id })
      .getOne();
    if (!user) throw new NotFoundException('User not found');
    const reactivating = dto.active === true && !user.active;
    const previousRole = user.role;
    const previousActive = user.active;
    const { password, ...rest } = dto;
    if (rest.email) {
      const email = rest.email.toLowerCase();
      const existing = await this.repo.findOne({ where: { email } });
      if (existing && existing.id !== id) throw new ConflictException('Email already in use');
      rest.email = email;
    }
    Object.assign(user, rest);
    if (password) {
      await this.assertPasswordPolicy(
        password,
        user.name,
        user.email,
        id,
        user.passwordHash,
      );
      await this.rememberPassword(id, user.passwordHash);
      user.passwordHash = await bcrypt.hash(password, 10);
      user.mustChangePassword = requirePasswordChange;
    }
    await this.repo.save(user);
    if (reactivating) {
      await this.repo.update(id, {
        failedLoginAttempts: 0,
        lockedUntil: null,
        permanentlyLocked: false,
      });
    }
    if (previousRole !== user.role || previousActive !== user.active || password) {
      const sessionToPreserve =
        password &&
        actorUserId === id &&
        previousRole === user.role &&
        previousActive === user.active
          ? preserveSessionId
          : undefined;
      await this.security.revokeUserSessions(id, sessionToPreserve);
    }
    if (previousRole !== user.role) {
      await this.audit.record('user.role_changed', {
        actorUserId,
        targetUserId: id,
        details: `${previousRole} -> ${user.role}`,
      });
    }
    if (previousActive !== user.active) {
      await this.audit.record(user.active ? 'user.activated' : 'user.deactivated', {
        actorUserId,
        targetUserId: id,
      });
    }
    if (password) {
      await this.audit.record('user.password_reset', {
        actorUserId,
        targetUserId: id,
      });
    }
    return this.findOne(id);
  }

  async changePassword(id: number, password: string, preserveSessionId?: string) {
    const user = await this.repo
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.id = :id', { id })
      .getOne();
    if (!user) throw new NotFoundException('User not found');
    if (!user.mustChangePassword) {
      throw new BadRequestException('A password change is not required for this account.');
    }
    await this.assertPasswordPolicy(
      password,
      user.name,
      user.email,
      id,
      user.passwordHash,
    );
    await this.rememberPassword(id, user.passwordHash);
    user.passwordHash = await bcrypt.hash(password, 10);
    user.mustChangePassword = false;
    await this.repo.save(user);
    await this.security.revokeUserSessions(id, preserveSessionId);
    await this.audit.record('user.password_changed', {
      actorUserId: id,
      targetUserId: id,
    });
    return { ok: true };
  }

  async updateProfilePhoto(id: number, profilePhoto: Buffer, profilePhotoMimeType: string) {
    await this.findOne(id);
    await this.repo.update(id, { profilePhoto, profilePhotoMimeType });
  }

  async getProfilePhoto(id: number) {
    const user = await this.repo.createQueryBuilder('u')
      .addSelect(['u.profilePhoto', 'u.profilePhotoMimeType'])
      .where('u.id = :id', { id })
      .getOne();
    if (!user?.profilePhoto || !user.profilePhotoMimeType) return null;
    return { data: user.profilePhoto, mimeType: user.profilePhotoMimeType };
  }

  async remove(id: number, actorUserId?: number) {
    await this.repo.remove(await this.findOne(id));
    await this.audit.record('user.deleted', {
      actorUserId,
      targetUserId: id,
    });
    return { deleted: true };
  }

  private async assertPasswordPolicy(
    password: string,
    name: string,
    email: string,
    userId?: number,
    currentPasswordHash?: string,
    manager: EntityManager = this.repo.manager,
  ) {
    const settings = await this.security.getSettings();
    if (password.length < settings.minimumPasswordLength) {
      throw new BadRequestException(
        `Password must be at least ${settings.minimumPasswordLength} characters long.`,
      );
    }
    const missingRequirements = [
      settings.passwordRequiresUppercase && !/[A-Z]/.test(password) && 'an uppercase letter',
      settings.passwordRequiresLowercase && !/[a-z]/.test(password) && 'a lowercase letter',
      settings.passwordRequiresNumber && !/\d/.test(password) && 'a number',
      settings.passwordRequiresSymbol && !/[^A-Za-z0-9]/.test(password) && 'a symbol',
    ].filter((requirement): requirement is string => typeof requirement === 'string');
    if (missingRequirements.length > 0) {
      throw new BadRequestException(
        `Password must include ${missingRequirements.join(', ')}.`,
      );
    }
    const normalizedPassword = password.toLowerCase().replace(/[^a-z0-9]/g, '');
    const identityParts = `${name} ${email.split('@')[0]}`
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((part) => part.length >= 3);
    if (identityParts.some((part) => normalizedPassword.includes(part))) {
      throw new BadRequestException('Password must not contain your name or username.');
    }
    const digits = password.replace(/\D/g, '');
    for (let index = 0; index + 2 < digits.length; index += 1) {
      const first = Number(digits[index]);
      const second = Number(digits[index + 1]);
      const third = Number(digits[index + 2]);
      if (
        (second - first === 1 && third - second === 1) ||
        (second - first === -1 && third - second === -1)
      ) {
        throw new BadRequestException('Password must not contain sequential numbers.');
      }
    }
    if (currentPasswordHash && await bcrypt.compare(password, currentPasswordHash)) {
      throw new BadRequestException('Choose a password different from the current password.');
    }
    if (userId && settings.passwordHistoryCount > 0) {
      const previousPasswords = await manager.find(PasswordHistory, {
        where: { userId },
        order: { createdAt: 'DESC', id: 'DESC' },
        take: settings.passwordHistoryCount,
      });
      for (const previous of previousPasswords) {
        if (await bcrypt.compare(password, previous.passwordHash)) {
          throw new BadRequestException(
            `Choose a password different from your last ${settings.passwordHistoryCount} passwords.`,
          );
        }
      }
    }
  }

  private async rememberPassword(userId: number, passwordHash: string) {
    const { passwordHistoryCount } = await this.security.getSettings();
    if (passwordHistoryCount < 1) return;
    await this.passwordHistory.save(
      this.passwordHistory.create({ userId, passwordHash }),
    );
    const entries = await this.passwordHistory.find({
      where: { userId },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    const expiredIds = entries
      .slice(passwordHistoryCount)
      .map((entry) => entry.id);
    if (expiredIds.length) {
      await this.passwordHistory.delete(expiredIds);
    }
  }
}
