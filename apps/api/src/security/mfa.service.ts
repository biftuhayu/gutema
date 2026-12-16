import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { IsNull, MoreThan, Repository } from 'typeorm';
import { SecretVault } from '../common/secret-vault';
import { User } from '../users/user.entity';
import { AuthChallenge, AuthChallengePurpose } from './auth-challenge.entity';
import {
  authenticatorUrl,
  generateRecoveryCodes,
  generateTotpSecret,
  matchingTotpStep,
} from './totp';

@Injectable()
export class MfaService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(AuthChallenge)
    private readonly challenges: Repository<AuthChallenge>,
    private readonly vault: SecretVault,
  ) {}

  async createChallenge(userId: number, purpose: AuthChallengePurpose) {
    const id = randomUUID();
    await this.challenges.save(
      this.challenges.create({
        id,
        userId,
        purpose,
        expiresAt: new Date(Date.now() + 5 * 60_000),
        consumedAt: null,
      }),
    );
    return id;
  }

  async getChallenge(
    id: string,
    userId: number,
    purpose: AuthChallengePurpose,
  ) {
    const challenge = await this.challenges.findOne({
      where: { id, userId, purpose, consumedAt: IsNull(), expiresAt: MoreThan(new Date()) },
    });
    if (!challenge) throw new UnauthorizedException('This sign-in challenge has expired.');
    return challenge;
  }

  async consumeChallenge(challenge: AuthChallenge) {
    const result = await this.challenges.update(
      {
        id: challenge.id,
        userId: challenge.userId,
        purpose: challenge.purpose,
        consumedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
      },
      { consumedAt: new Date() },
    );
    if (!result.affected) {
      throw new UnauthorizedException('This sign-in challenge has already been used.');
    }
  }

  async beginEnrollment(userId: number) {
    const user = await this.users
      .createQueryBuilder('u')
      .addSelect('u.mfaPendingSecretCiphertext')
      .where('u.id = :userId', { userId })
      .getOne();
    if (!user) throw new NotFoundException('User not found.');
    const secret = generateTotpSecret();
    user.mfaPendingSecretCiphertext = this.vault.encrypt(secret);
    await this.users.save(user);
    return {
      secret,
      otpauthUrl: authenticatorUrl(secret, user.email),
    };
  }

  async confirmEnrollment(userId: number, code: string) {
    const user = await this.users
      .createQueryBuilder('u')
      .addSelect(['u.mfaPendingSecretCiphertext', 'u.mfaRecoveryCodeHashes'])
      .where('u.id = :userId', { userId })
      .getOne();
    if (!user?.mfaPendingSecretCiphertext) {
      throw new BadRequestException('Start authenticator setup before confirming it.');
    }
    const secret = this.vault.decrypt(user.mfaPendingSecretCiphertext);
    const step = matchingTotpStep(secret, code);
    if (step === null) return null;
    const recoveryCodes = generateRecoveryCodes();
    user.mfaEnabled = true;
    user.mfaSecretCiphertext = this.vault.encrypt(secret);
    user.mfaPendingSecretCiphertext = null;
    user.mfaRecoveryCodeHashes = JSON.stringify(
      recoveryCodes.map((recoveryCode) => this.hashRecoveryCode(recoveryCode)),
    );
    user.mfaLastUsedStep = step;
    await this.users.save(user);
    return { enabled: true, recoveryCodes };
  }

  async verifyLoginCode(userId: number, code: string) {
    return this.users.manager.transaction(async (manager) => {
      const user = await manager
        .createQueryBuilder(User, 'u')
        .setLock('pessimistic_write')
        .addSelect([
          'u.mfaSecretCiphertext',
          'u.mfaRecoveryCodeHashes',
          'u.mfaLastUsedStep',
        ])
        .where('u.id = :userId', { userId })
        .getOne();
      if (!user?.mfaEnabled || !user.mfaSecretCiphertext) {
        throw new UnauthorizedException('Authenticator verification is not enabled.');
      }

      const secret = this.vault.decrypt(user.mfaSecretCiphertext);
      const step = matchingTotpStep(secret, code);
      if (step !== null && (user.mfaLastUsedStep === null || step > user.mfaLastUsedStep)) {
        user.mfaLastUsedStep = step;
        await manager.save(user);
        return true;
      }

      const recoveryCodes = this.parseRecoveryHashes(user.mfaRecoveryCodeHashes);
      const recoveryHash = this.hashRecoveryCode(code);
      const matchingIndex = recoveryCodes.findIndex((hash) =>
        timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(recoveryHash, 'hex')),
      );
      if (matchingIndex < 0) return false;
      recoveryCodes.splice(matchingIndex, 1);
      user.mfaRecoveryCodeHashes = JSON.stringify(recoveryCodes);
      await manager.save(user);
      return true;
    });
  }

  async disable(userId: number, code: string) {
    const user = await this.users
      .createQueryBuilder('u')
      .addSelect([
        'u.mfaSecretCiphertext',
        'u.mfaPendingSecretCiphertext',
        'u.mfaRecoveryCodeHashes',
        'u.mfaLastUsedStep',
      ])
      .where('u.id = :userId', { userId })
      .getOne();
    if (!user?.mfaEnabled || !user.mfaSecretCiphertext) {
      throw new BadRequestException('Authenticator verification is not enabled.');
    }
    const isValid = await this.verifyLoginCode(userId, code);
    if (!isValid) return null;
    user.mfaEnabled = false;
    user.mfaSecretCiphertext = null;
    user.mfaPendingSecretCiphertext = null;
    user.mfaRecoveryCodeHashes = null;
    user.mfaLastUsedStep = null;
    await this.users.save(user);
    return { enabled: false };
  }

  private hashRecoveryCode(code: string) {
    return createHash('sha256').update(code.replace(/-/g, '').toUpperCase()).digest('hex');
  }

  private parseRecoveryHashes(value: string | null) {
    if (!value) return [];
    const parsed: unknown = JSON.parse(value);
    if (
      !Array.isArray(parsed) ||
      !parsed.every(
        (hash): hash is string => typeof hash === 'string' && /^[\da-f]{64}$/i.test(hash),
      )
    ) {
      throw new Error('Stored authenticator recovery codes are invalid.');
    }
    return parsed;
  }
}
