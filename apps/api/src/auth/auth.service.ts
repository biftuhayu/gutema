import {
  HttpException,
  Injectable,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHmac, randomInt, randomUUID, timingSafeEqual } from 'crypto';
import { MfaService } from '../security/mfa.service';
import { SecurityService } from '../security/security.service';
import { SecurityAuditService } from '../security/security-audit.service';
import { UsersService } from '../users/users.service';

const LOCKED_STATUS_CODE = 423;
const LOGIN_CAPTCHA_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

@Injectable()
export class AuthService {
  constructor(
    private users: UsersService,
    private jwt: JwtService,
    private config: ConfigService,
    private security: SecurityService,
    private mfa: MfaService,
    private audit: SecurityAuditService,
  ) {}

  async login(
    email: string,
    password: string,
    ipAddress: string,
    captchaToken?: string,
    captchaCode?: string,
  ) {
    try {
      await this.security.assertSignInAllowed(ipAddress);
    } catch (error) {
      if (error instanceof HttpException && error.getStatus() === HttpStatus.TOO_MANY_REQUESTS) {
        await this.audit.record('auth.rate_limited', { ipAddress });
      }
      throw error;
    }
    const user = await this.users.findByEmailWithHash(email);
    const now = new Date();
    if (user?.permanentlyLocked) {
      await this.audit.record('auth.login_blocked', {
        targetUserId: user.id,
        ipAddress,
        details: 'Permanently locked account',
      });
      const { permanentLockoutLimit } = await this.security.getSettings();
      throw this.permanentLockoutException(
        user.failedLoginAttempts,
        permanentLockoutLimit,
      );
    }
    if (user?.lockedUntil && user.lockedUntil > now) {
      await this.audit.record('auth.login_blocked', {
        targetUserId: user.id,
        ipAddress,
        details: 'Temporarily locked account',
      });
      const { failedLoginLimit } = await this.security.getSettings();
      throw this.lockoutException(
        user.lockedUntil,
        user.failedLoginAttempts,
        failedLoginLimit,
      );
    }
    if (user?.lockedUntil && user.lockedUntil <= now) {
      await this.users.clearExpiredLoginLock(user.id);
    }
    const settings = await this.security.getSettings();
    const captchaRequired =
      !!user?.active &&
      user.failedLoginAttempts >= Math.max(1, settings.failedLoginLimit - 1);
    if (captchaRequired) {
      if (!captchaToken || !captchaCode) {
        throw this.loginCaptchaRequiredException(
          user.failedLoginAttempts,
          settings.failedLoginLimit,
        );
      }
      await this.verifyLoginCaptcha(
        captchaToken,
        captchaCode,
        ipAddress,
        user.failedLoginAttempts,
        settings.failedLoginLimit,
      );
    }
    const ok = user && user.active && (await bcrypt.compare(password, user.passwordHash));
    if (!ok) {
      const rateLimited = await this.security.recordSignInFailure(ipAddress);
      await this.audit.record('auth.login_failed', {
        targetUserId: user?.id,
        ipAddress,
      });
      if (user?.active) {
        const {
          failedLoginLimit,
          lockoutDurationMinutes,
          permanentLockoutLimit,
        } = await this.security.getSettings();
        const failedLogin = await this.users.recordFailedLogin(
          user.id,
          failedLoginLimit,
          lockoutDurationMinutes,
          permanentLockoutLimit,
        );
        if (failedLogin?.permanentlyLocked) {
          await this.audit.record('auth.account_permanently_locked', {
            targetUserId: user.id,
            ipAddress,
          });
        } else if (failedLogin?.lockedUntil) {
          await this.audit.record('auth.account_temporarily_locked', {
            targetUserId: user.id,
            ipAddress,
          });
        }
        if (failedLogin?.permanentlyLocked) {
          throw this.permanentLockoutException(
            failedLogin.failedAttempts,
            failedLogin.failedLoginLimit,
          );
        }
        if (failedLogin?.lockedUntil) {
          throw this.lockoutException(
            failedLogin.lockedUntil,
            failedLogin.failedAttempts,
            failedLogin.failedLoginLimit,
          );
        }
        if (failedLogin) {
          throw this.failedLoginException(
            failedLogin.failedAttempts,
            failedLogin.failedLoginLimit,
            failedLogin.failedAttempts >= Math.max(1, failedLogin.failedLoginLimit - 1),
          );
        }
      }
      if (rateLimited) {
        await this.audit.record('auth.rate_limited', { ipAddress });
        throw new HttpException(
          'Too many sign-in attempts from this network. Try again after the rate-limit window.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      throw new UnauthorizedException('Invalid email or password');
    }
    await this.users.clearFailedLoginAttempts(user.id);
    if (user.mfaEnabled) {
      return this.startMfaChallenge(user.id, 'mfa-login');
    }
    if (user.role === 'admin' && settings.requireMfaForAdmins) {
      const challenge = await this.startMfaChallenge(user.id, 'mfa-setup');
      const setup = await this.mfa.beginEnrollment(user.id);
      await this.audit.record('auth.mfa_setup_required', {
        actorUserId: user.id,
        targetUserId: user.id,
        ipAddress,
      });
      return { ...challenge, mfaSetupRequired: true, ...setup };
    }
    return this.issueAccessToken(user, ipAddress);
  }

  async createLoginCaptcha() {
    const code = Array.from({ length: 5 }, () =>
      LOGIN_CAPTCHA_ALPHABET[randomInt(LOGIN_CAPTCHA_ALPHABET.length)],
    ).join('');
    const challengeToken = await this.jwt.signAsync(
      {
        purpose: 'login-captcha',
        codeHash: this.hashLoginCaptcha(code),
      },
      { expiresIn: '5m' },
    );
    const characters = [...code].map((character, index) => {
      const x = 20 + index * 29;
      const y = 35 + randomInt(-4, 5);
      const rotation = randomInt(-16, 17);
      return `<text x="${x}" y="${y}" transform="rotate(${rotation} ${x} ${y})" fill="${['#174f76', '#8a3451', '#326b47', '#70508d', '#9a5d19'][index]}" font-family="Arial, sans-serif" font-size="27" font-weight="700">${character}</text>`;
    }).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="166" height="52" viewBox="0 0 166 52"><rect width="166" height="52" rx="6" fill="#f7f8fa"/><path d="M4 13L161 39M8 45L152 8M18 3L146 48" stroke="#9aa3ad" stroke-width="1" opacity=".55"/>${characters}<path d="M0 49L166 17" stroke="#526778" stroke-width="1" opacity=".45"/></svg>`;
    return {
      challengeToken,
      image: `data:image/svg+xml,${encodeURIComponent(svg)}`,
    };
  }

  private async verifyLoginCaptcha(
    challengeToken: string,
    code: string,
    ipAddress: string,
    failedAttempts: number,
    failedLoginLimit: number,
  ) {
    let payload: { purpose?: string; codeHash?: string };
    try {
      payload = await this.jwt.verifyAsync(challengeToken);
    } catch {
      payload = {};
    }

    const expectedHash =
      payload.purpose === 'login-captcha' && typeof payload.codeHash === 'string'
        ? Buffer.from(payload.codeHash)
        : Buffer.alloc(0);
    const submittedHash = Buffer.from(this.hashLoginCaptcha(code.trim().toUpperCase()));
    const valid =
      expectedHash.length === submittedHash.length &&
      expectedHash.length > 0 &&
      timingSafeEqual(expectedHash, submittedHash);
    if (valid) return;

    const rateLimited = await this.security.recordSignInFailure(ipAddress);
    await this.audit.record('auth.login_captcha_failed', { ipAddress });
    if (rateLimited) {
      await this.audit.record('auth.rate_limited', { ipAddress });
      throw new HttpException(
        'Too many sign-in attempts from this network. Try again after the rate-limit window.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    throw new UnauthorizedException({
      message: 'The verification code is incorrect or expired.',
      captchaRequired: true,
      failedAttempts,
      failedLoginLimit,
    });
  }

  private hashLoginCaptcha(code: string) {
    return createHmac('sha256', this.config.getOrThrow<string>('JWT_SECRET'))
      .update(code)
      .digest('hex');
  }

  async completeMfaLogin(challengeToken: string, code: string, ipAddress: string) {
    await this.assertMfaRequestAllowed(ipAddress);
    const challenge = await this.verifyChallengeToken(challengeToken, 'mfa-login');
    if (!(await this.mfa.verifyLoginCode(challenge.userId, code))) {
      await this.recordMfaFailure(challenge.userId, ipAddress, 'login');
    }
    await this.mfa.consumeChallenge(challenge);
    const user = await this.users.findOne(challenge.userId);
    if (!user.active) throw new UnauthorizedException('This account is disabled.');
    return this.issueAccessToken(user, ipAddress, 'Authenticator verified');
  }

  async getMfaSetup(challengeToken: string) {
    const challenge = await this.verifyChallengeToken(challengeToken, 'mfa-setup');
    return this.mfa.beginEnrollment(challenge.userId);
  }

  async completeMfaSetup(
    challengeToken: string,
    code: string,
    ipAddress: string,
  ) {
    await this.assertMfaRequestAllowed(ipAddress);
    const challenge = await this.verifyChallengeToken(challengeToken, 'mfa-setup');
    const result = await this.mfa.confirmEnrollment(
      challenge.userId,
      code,
    );
    if (!result) {
      await this.recordMfaFailure(challenge.userId, ipAddress, 'setup');
      throw new UnauthorizedException('Invalid authenticator code.');
    }
    await this.mfa.consumeChallenge(challenge);
    const user = await this.users.findOne(challenge.userId);
    if (!user.active) throw new UnauthorizedException('This account is disabled.');
    await this.audit.record('auth.mfa_enrolled', {
      actorUserId: user.id,
      targetUserId: user.id,
      ipAddress,
    });
    const login = await this.issueAccessToken(
      user,
      ipAddress,
      'Authenticator enrollment completed',
    );
    return { ...login, recoveryCodes: result.recoveryCodes };
  }

  async enrollCurrentUser(
    userId: number,
    email: string,
    password: string,
    ipAddress: string,
  ) {
    await this.assertMfaRequestAllowed(ipAddress);
    await this.verifyMfaPassword(userId, email, password, ipAddress);
    return this.mfa.beginEnrollment(userId);
  }

  async confirmCurrentUserMfa(userId: number, code: string, ipAddress: string) {
    await this.assertMfaRequestAllowed(ipAddress);
    const result = await this.mfa.confirmEnrollment(userId, code);
    if (!result) await this.recordMfaFailure(userId, ipAddress, 'setup');
    return result;
  }

  async disableCurrentUserMfa(
    userId: number,
    email: string,
    password: string,
    code: string,
    ipAddress: string,
  ) {
    await this.assertMfaRequestAllowed(ipAddress);
    const settings = await this.security.getSettings();
    const user = await this.users.findOne(userId);
    if (settings.requireMfaForAdmins && user.role === 'admin') {
      throw new UnauthorizedException(
        'MFA is required for administrator accounts and cannot be disabled.',
      );
    }
    await this.verifyMfaPassword(userId, email, password, ipAddress);
    const result = await this.mfa.disable(userId, code);
    if (!result) await this.recordMfaFailure(userId, ipAddress, 'disable');
    return result;
  }

  private async startMfaChallenge(
    userId: number,
    purpose: 'mfa-login' | 'mfa-setup',
  ) {
    const id = await this.mfa.createChallenge(userId, purpose);
    const challengeToken = await this.jwt.signAsync(
      { sub: userId, jti: id, challenge: purpose },
      { expiresIn: '5m' },
    );
    return {
      challengeToken,
      ...(purpose === 'mfa-login' ? { mfaRequired: true } : {}),
    };
  }

  private async verifyChallengeToken(
    challengeToken: string,
    purpose: 'mfa-login' | 'mfa-setup',
  ) {
    let payload: { sub?: number; jti?: string; challenge?: string };
    try {
      payload = await this.jwt.verifyAsync(challengeToken);
    } catch {
      throw new UnauthorizedException('This sign-in challenge has expired.');
    }
    if (
      typeof payload.sub !== 'number' ||
      typeof payload.jti !== 'string' ||
      payload.challenge !== purpose
    ) {
      throw new UnauthorizedException('This sign-in challenge is invalid.');
    }
    return this.mfa.getChallenge(payload.jti, payload.sub, purpose);
  }

  private async assertMfaRequestAllowed(ipAddress: string) {
    try {
      await this.security.assertSignInAllowed(ipAddress);
    } catch (error) {
      if (error instanceof HttpException && error.getStatus() === HttpStatus.TOO_MANY_REQUESTS) {
        await this.audit.record('auth.rate_limited', { ipAddress });
      }
      throw error;
    }
  }

  private async recordMfaFailure(
    userId: number,
    ipAddress: string,
    purpose: 'login' | 'setup' | 'disable',
  ) {
    const rateLimited = await this.security.recordSignInFailure(ipAddress);
    await this.audit.record('auth.mfa_failed', {
      targetUserId: userId,
      ipAddress,
      details: purpose,
    });
    if (rateLimited) {
      await this.audit.record('auth.rate_limited', { ipAddress });
      throw new HttpException(
        'Too many sign-in attempts from this network. Try again after the rate-limit window.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    throw new UnauthorizedException('The authenticator or recovery code is invalid.');
  }

  private async verifyMfaPassword(
    userId: number,
    email: string,
    password: string,
    ipAddress: string,
  ) {
    const user = await this.users.findByEmailWithHash(email);
    if (
      !user ||
      user.id !== userId ||
      !user.active ||
      !(await bcrypt.compare(password, user.passwordHash))
    ) {
      const rateLimited = await this.security.recordSignInFailure(ipAddress);
      await this.audit.record('auth.mfa_password_failed', {
        targetUserId: userId,
        ipAddress,
      });
      if (rateLimited) {
        await this.audit.record('auth.rate_limited', { ipAddress });
        throw new HttpException(
          'Too many verification attempts from this network. Try again after the rate-limit window.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      throw new UnauthorizedException('Incorrect password. Please try again.');
    }
  }

  private async issueAccessToken(user: {
    id: number;
    email: string;
    name: string;
    role: string;
    mustChangePassword: boolean;
  }, ipAddress: string, details?: string) {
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
    await this.audit.record('auth.login_succeeded', {
      actorUserId: user.id,
      targetUserId: user.id,
      ipAddress,
      sessionId,
      details,
    });
    return {
      accessToken,
      passwordChangeRequired: user.mustChangePassword,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    };
  }

  private failedLoginException(
    failedAttempts: number,
    failedLoginLimit: number,
    captchaRequired: boolean,
  ) {
    return new UnauthorizedException({
      message: 'Invalid email or password',
      failedAttempts,
      failedLoginLimit,
      captchaRequired,
    });
  }

  private loginCaptchaRequiredException(
    failedAttempts: number,
    failedLoginLimit: number,
  ) {
    return new HttpException(
      {
        message: 'Complete the verification code before continuing.',
        captchaRequired: true,
        failedAttempts,
        failedLoginLimit,
      },
      HttpStatus.PRECONDITION_REQUIRED,
    );
  }

  private lockoutException(
    lockedUntil: Date,
    failedAttempts: number,
    failedLoginLimit: number,
  ) {
    return new HttpException(
      {
        statusCode: LOCKED_STATUS_CODE,
        message: 'Too many failed sign-in attempts. This account is temporarily locked.',
        failedAttempts,
        failedLoginLimit,
        lockedUntil: lockedUntil.toISOString(),
      },
      LOCKED_STATUS_CODE,
    );
  }

  async verifyPassword(email: string, password: string) {
    const user = await this.users.findByEmailWithHash(email);
    if (!user || !user.active || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException('Incorrect password. Please try again.');
    }
    return { ok: true };
  }

  private permanentLockoutException(
    failedAttempts: number,
    failedLoginLimit: number,
  ) {
    return new HttpException(
      {
        statusCode: LOCKED_STATUS_CODE,
        message:
          'This account has been permanently locked after repeated failed sign-in attempts. Contact an administrator to unlock it.',
        failedAttempts,
        failedLoginLimit,
        permanentlyLocked: true,
      },
      LOCKED_STATUS_CODE,
    );
  }
}
