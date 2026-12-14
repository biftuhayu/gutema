import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { SecurityService } from '../security/security.service';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(
    private users: UsersService,
    private jwt: JwtService,
    private security: SecurityService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.users.findByEmailWithHash(email);
    const now = new Date();
    if (user?.lockedUntil && user.lockedUntil > now) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (user?.lockedUntil && user.lockedUntil <= now) {
      await this.users.clearFailedLoginAttempts(user.id);
    }
    const ok = user && user.active && (await bcrypt.compare(password, user.passwordHash));
    if (!ok) {
      if (user?.active) {
        const { failedLoginLimit, lockoutDurationMinutes } = await this.security.getSettings();
        await this.users.recordFailedLogin(user.id, failedLoginLimit, lockoutDurationMinutes);
      }
      throw new UnauthorizedException('Invalid email or password');
    }
    await this.users.clearFailedLoginAttempts(user.id);
    const sessionId = randomUUID();
    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
      jti: sessionId,
    });
    const tokenPayload = this.jwt.decode(accessToken);
    if (!tokenPayload || typeof tokenPayload !== 'object' || typeof tokenPayload.exp !== 'number') {
      throw new Error('Unable to determine the access token expiration.');
    }
    await this.security.createSession(sessionId, user.id, new Date(tokenPayload.exp * 1000));
    return {
      accessToken,
      passwordChangeRequired: user.mustChangePassword,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    };
  }

  async verifyPassword(email: string, password: string) {
    const user = await this.users.findByEmailWithHash(email);
    if (!user || !user.active || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException('Incorrect password. Please try again.');
    }
    return { ok: true };
  }
}
