import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

@Injectable()
export class SecretVault {
  constructor(private config: ConfigService) {}

  encrypt(value: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.encryptionKey(), iv);
    const ciphertext = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
    return [iv, cipher.getAuthTag(), ciphertext]
      .map((part) => part.toString('base64'))
      .join('.');
  }

  decrypt(payload: string): string {
    const [encodedIv, encodedTag, encodedCiphertext, extra] = payload.split('.');
    if (!encodedIv || !encodedTag || !encodedCiphertext || extra !== undefined) {
      throw new InternalServerErrorException('Could not decrypt the saved secret.');
    }
    try {
      const decipher = createDecipheriv(
        'aes-256-gcm',
        this.encryptionKey(),
        Buffer.from(encodedIv, 'base64'),
      );
      decipher.setAuthTag(Buffer.from(encodedTag, 'base64'));
      return Buffer.concat([
        decipher.update(Buffer.from(encodedCiphertext, 'base64')),
        decipher.final(),
      ]).toString('utf8');
    } catch {
      throw new InternalServerErrorException(
        'Could not decrypt the saved secret. Check ACCOUNT_VAULT_KEY.',
      );
    }
  }

  private encryptionKey(): Buffer {
    const configuredKey = this.config.get<string>('ACCOUNT_VAULT_KEY')?.trim();
    if (!configuredKey) {
      throw new InternalServerErrorException(
        'Secret storage is not configured. Set ACCOUNT_VAULT_KEY.',
      );
    }
    const key = Buffer.from(configuredKey, 'base64');
    const canonicalKey = key.toString('base64').replace(/=+$/, '');
    if (
      key.length !== 32 ||
      canonicalKey !== configuredKey.replace(/=+$/, '')
    ) {
      throw new InternalServerErrorException(
        'ACCOUNT_VAULT_KEY must be a base64-encoded 32-byte key.',
      );
    }
    return key;
  }
}
