import { ConflictException, Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { Role } from '../common/roles';
import { User } from './user.entity';
import { CreateUserDto, UpdateUserDto } from './users.dto';

@Injectable()
export class UsersService implements OnModuleInit {
  private log = new Logger('Users');
  constructor(@InjectRepository(User) private repo: Repository<User>, private config: ConfigService) {}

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

  async update(id: number, dto: UpdateUserDto) {
    const user = await this.findOne(id);
    const { password, ...rest } = dto;
    if (rest.email) {
      const email = rest.email.toLowerCase();
      const existing = await this.repo.findOne({ where: { email } });
      if (existing && existing.id !== id) throw new ConflictException('Email already in use');
      rest.email = email;
    }
    Object.assign(user, rest);
    if (password) user.passwordHash = await bcrypt.hash(password, 10);
    await this.repo.save(user);
    return this.findOne(id);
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
