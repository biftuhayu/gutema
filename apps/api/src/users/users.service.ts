import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { Role } from '../common/roles';
import { SecurityService } from '../security/security.service';
import { User } from './user.entity';
import { CreateUserDto, UpdateUserDto } from './users.dto';

@Injectable()
export class UsersService implements OnModuleInit {
  private log = new Logger('Users');
  constructor(
    @InjectRepository(User) private repo: Repository<User>,
    private config: ConfigService,
    private security: SecurityService,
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

  async recordFailedLogin(id: number, limit: number, lockoutMinutes: number) {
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
    if (user && user.failedLoginAttempts >= limit) {
      await this.repo.update(id, {
        lockedUntil: new Date(Date.now() + lockoutMinutes * 60_000),
      });
    }
  }

  clearFailedLoginAttempts(id: number) {
    return this.repo.update(id, { failedLoginAttempts: 0, lockedUntil: null });
  }

  async findOne(id: number) {
    const u = await this.repo.findOne({ where: { id } });
    if (!u) throw new NotFoundException('User not found');
    return u;
  }

  async create(dto: CreateUserDto, profilePhoto?: { data: Buffer; mimeType: string }) {
    const email = dto.email.toLowerCase();
    if (await this.repo.findOne({ where: { email } })) throw new ConflictException('Email already in use');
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
    const { passwordHash, profilePhoto: _photo, profilePhotoMimeType: _mimeType, ...safe } = saved;
    return safe;
  }

  async update(id: number, dto: UpdateUserDto, requirePasswordChange = false) {
    const user = await this.findOne(id);
    const { password, ...rest } = dto;
    if (rest.email) {
      const email = rest.email.toLowerCase();
      const existing = await this.repo.findOne({ where: { email } });
      if (existing && existing.id !== id) throw new ConflictException('Email already in use');
      rest.email = email;
    }
    Object.assign(user, rest);
    if (password) {
      user.passwordHash = await bcrypt.hash(password, 10);
      user.mustChangePassword = requirePasswordChange;
    }
    await this.repo.save(user);
    return this.findOne(id);
  }

  async changePassword(id: number, password: string) {
    const user = await this.repo
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.id = :id', { id })
      .getOne();
    if (!user) throw new NotFoundException('User not found');
    if (!user.mustChangePassword) {
      throw new BadRequestException('A password change is not required for this account.');
    }
    const { minimumPasswordLength } = await this.security.getPasswordPolicy();
    if (password.length < minimumPasswordLength) {
      throw new BadRequestException(`Password must be at least ${minimumPasswordLength} characters long.`);
    }
    if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
      throw new BadRequestException('Use uppercase and lowercase letters, a number, and a symbol.');
    }
    const normalizedPassword = password.toLowerCase().replace(/[^a-z0-9]/g, '');
    const identityParts = `${user.name} ${user.email.split('@')[0]}`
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
      if ((second - first === 1 && third - second === 1) || (second - first === -1 && third - second === -1)) {
        throw new BadRequestException('Password must not contain sequential numbers.');
      }
    }
    if (await bcrypt.compare(password, user.passwordHash)) {
      throw new BadRequestException('Choose a password different from the temporary password.');
    }
    user.passwordHash = await bcrypt.hash(password, 10);
    user.mustChangePassword = false;
    await this.repo.save(user);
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

  async remove(id: number) {
    await this.repo.remove(await this.findOne(id));
    return { deleted: true };
  }
}
