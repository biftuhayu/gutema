import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { Repository } from 'typeorm';
import { DNS_ADDRESS_STATUSES, type DnsAddressStatus } from '@app/types';
import { CreateDnsAddressDto, UpdateDnsAddressDto } from './dns-address.dto';
import { DnsAddressRecord } from './dns-address.entity';

type PublicDnsAddressRecord = Omit<DnsAddressRecord, 'secretCiphertext'> & {
  hasSecret: boolean;
};

@Injectable()
export class DnsAddressService {
  constructor(
    @InjectRepository(DnsAddressRecord)
    private readonly records: Repository<DnsAddressRecord>,
    private readonly config: ConfigService,
  ) {}

  async findAll(): Promise<PublicDnsAddressRecord[]> {
    const records = await this.records.find({
      select: [
        'id',
        'name',
        'email',
        'provider',
        'status',
        'links',
        'purpose',
        'dnsDetails',
        'notes',
        'secretCiphertext',
        'createdAt',
        'updatedAt',
      ],
      order: { name: 'ASC', id: 'ASC' },
    });
    return records.map(({ secretCiphertext, ...record }) => ({
      ...record,
      status: this.normalizeStatus(record.status),
      hasSecret: Boolean(secretCiphertext),
    }));
  }

  async create(dto: CreateDnsAddressDto): Promise<PublicDnsAddressRecord> {
    const record = this.records.create({
      name: dto.name.trim(),
      email: this.requiredEmail(dto.email),
      provider: this.optionalText(dto.provider),
      status: dto.status,
      links: this.optionalText(dto.links),
      purpose: this.optionalText(dto.purpose),
      dnsDetails: this.optionalText(dto.dnsDetails),
      notes: this.optionalText(dto.notes),
      secretCiphertext: dto.secret ? this.encrypt(dto.secret) : null,
    });
    return this.toPublicRecord(await this.records.save(record));
  }

  async update(id: number, dto: UpdateDnsAddressDto): Promise<PublicDnsAddressRecord> {
    const record = await this.records.findOne({ where: { id }, select: [
      'id',
      'name',
      'email',
      'provider',
      'status',
      'links',
      'purpose',
      'dnsDetails',
      'notes',
      'secretCiphertext',
      'createdAt',
      'updatedAt',
    ] });
    if (!record) throw new NotFoundException('DNS address record not found.');

    if (dto.name !== undefined) record.name = dto.name.trim();
    if (dto.email !== undefined) record.email = this.requiredEmail(dto.email);
    if (dto.provider !== undefined) record.provider = this.optionalText(dto.provider);
    if (dto.status !== undefined) record.status = dto.status;
    if (dto.links !== undefined) record.links = this.optionalText(dto.links);
    if (dto.purpose !== undefined) record.purpose = this.optionalText(dto.purpose);
    if (dto.dnsDetails !== undefined) record.dnsDetails = this.optionalText(dto.dnsDetails);
    if (dto.notes !== undefined) record.notes = this.optionalText(dto.notes);
    if (dto.clearSecret) record.secretCiphertext = null;
    else if (dto.secret !== undefined && dto.secret !== '') {
      record.secretCiphertext = this.encrypt(dto.secret);
    }

    return this.toPublicRecord(await this.records.save(record));
  }

  async revealSecret(id: number): Promise<{ secret: string }> {
    const record = await this.records.findOne({
      where: { id },
      select: ['id', 'secretCiphertext'],
    });
    if (!record) throw new NotFoundException('DNS address record not found.');
    if (!record.secretCiphertext) {
      throw new BadRequestException('No password or recovery secret is saved for this account.');
    }
    return { secret: this.decrypt(record.secretCiphertext) };
  }

  async remove(id: number): Promise<{ deleted: true }> {
    const result = await this.records.delete(id);
    if (!result.affected) throw new NotFoundException('DNS address record not found.');
    return { deleted: true };
  }

  private toPublicRecord(record: DnsAddressRecord): PublicDnsAddressRecord {
    const { secretCiphertext, ...safeRecord } = record;
    return {
      ...safeRecord,
      status: this.normalizeStatus(safeRecord.status),
      hasSecret: Boolean(secretCiphertext),
    };
  }

  private normalizeStatus(status: string): DnsAddressStatus {
    return DNS_ADDRESS_STATUSES.find((candidate) => candidate === status) ?? 'other';
  }

  private optionalText(value?: string | null): string | null {
    return value?.trim() || null;
  }

  private requiredEmail(value?: string | null): string {
    const email = value?.trim();
    if (!email) throw new BadRequestException('Email address is required.');
    return email;
  }

  private encryptionKey(): Buffer {
    const configuredKey = this.config.get<string>('ACCOUNT_VAULT_KEY')?.trim();
    if (!configuredKey) {
      throw new InternalServerErrorException(
        'Account secret storage is not configured. Set ACCOUNT_VAULT_KEY.',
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

  private encrypt(value: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.encryptionKey(), iv);
    const ciphertext = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
    return [iv, cipher.getAuthTag(), ciphertext]
      .map((part) => part.toString('base64'))
      .join('.');
  }

  private decrypt(payload: string): string {
    const [encodedIv, encodedTag, encodedCiphertext, extra] = payload.split('.');
    if (!encodedIv || !encodedTag || !encodedCiphertext || extra !== undefined) {
      throw new InternalServerErrorException('Could not decrypt the saved account secret.');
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
        'Could not decrypt the saved account secret. Check ACCOUNT_VAULT_KEY.',
      );
    }
  }
}
