import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isEmail } from 'class-validator';
import {
  DNS_ADDRESS_CATEGORIES,
  DNS_ADDRESS_STATUSES,
  type DnsAddressCategory,
  type DnsAddressStatus,
} from '@app/types';
import { CreateDnsAddressDto, UpdateDnsAddressDto } from './dns-address.dto';
import { DnsAddressRecord } from './dns-address.entity';
import { SecretVault } from '../common/secret-vault';

type PublicDnsAddressRecord = Omit<DnsAddressRecord, 'secretCiphertext'> & {
  hasSecret: boolean;
};

@Injectable()
export class DnsAddressService {
  constructor(
    @InjectRepository(DnsAddressRecord)
    private readonly records: Repository<DnsAddressRecord>,
    private readonly secretVault: SecretVault,
  ) {}

  async findAll(categoryValue?: string): Promise<PublicDnsAddressRecord[]> {
    const category = this.normalizeCategory(categoryValue);
    const records = await this.records.find({
      where: { category },
      select: [
        'id',
        'category',
        'name',
        'email',
        'provider',
        'platform',
        'username',
        'profileUrl',
        'domain',
        'registrar',
        'hostingProvider',
        'adminUrl',
        'expiryDate',
        'status',
        'sortOrder',
        'links',
        'purpose',
        'dnsDetails',
        'notes',
        'secretCiphertext',
        'createdAt',
        'updatedAt',
      ],
      order: { sortOrder: 'ASC', name: 'ASC', id: 'ASC' },
    });
    return records.map(({ secretCiphertext, ...record }) => ({
      ...record,
      status: this.normalizeStatus(record.status),
      hasSecret: Boolean(secretCiphertext),
    }));
  }

  async create(dto: CreateDnsAddressDto): Promise<PublicDnsAddressRecord> {
    const category = this.normalizeCategory(dto.category);
    const lastRecord = await this.records.findOne({
      where: { category },
      select: ['id', 'sortOrder'],
      order: { sortOrder: 'DESC', id: 'DESC' },
    });
    const record = this.records.create({
      category,
      sortOrder: (lastRecord?.sortOrder ?? -1) + 1,
      name: dto.name.trim(),
      email: this.normalizeEmail(category, dto.email),
      provider: this.optionalText(dto.provider),
      platform: this.requiredSocialPlatform(category, dto.platform),
      username: this.optionalText(dto.username),
      profileUrl: this.optionalText(dto.profileUrl),
      domain: this.requiredWebsiteDomain(category, dto.domain),
      registrar: this.optionalText(dto.registrar),
      hostingProvider: this.optionalText(dto.hostingProvider),
      adminUrl: this.optionalText(dto.adminUrl),
      expiryDate: this.optionalText(dto.expiryDate),
      status: dto.status,
      links: this.optionalText(dto.links),
      purpose: this.optionalText(dto.purpose),
      dnsDetails: this.optionalText(dto.dnsDetails),
      notes: this.optionalText(dto.notes),
      secretCiphertext: dto.secret ? this.secretVault.encrypt(dto.secret) : null,
    });
    return this.toPublicRecord(await this.records.save(record));
  }

  async update(id: number, dto: UpdateDnsAddressDto): Promise<PublicDnsAddressRecord> {
    const record = await this.records.findOne({ where: { id }, select: [
      'id',
      'category',
      'name',
      'email',
      'provider',
      'platform',
      'username',
      'profileUrl',
      'domain',
      'registrar',
      'hostingProvider',
      'adminUrl',
      'expiryDate',
      'status',
      'sortOrder',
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
    if (dto.email !== undefined) {
      record.email = this.normalizeEmail(record.category, dto.email);
    }
    if (dto.provider !== undefined) record.provider = this.optionalText(dto.provider);
    if (dto.platform !== undefined) {
      record.platform = this.requiredSocialPlatform(record.category, dto.platform);
    }
    if (dto.username !== undefined) record.username = this.optionalText(dto.username);
    if (dto.profileUrl !== undefined) record.profileUrl = this.optionalText(dto.profileUrl);
    if (dto.domain !== undefined) {
      record.domain = this.requiredWebsiteDomain(record.category, dto.domain);
    }
    if (dto.registrar !== undefined) record.registrar = this.optionalText(dto.registrar);
    if (dto.hostingProvider !== undefined) {
      record.hostingProvider = this.optionalText(dto.hostingProvider);
    }
    if (dto.adminUrl !== undefined) record.adminUrl = this.optionalText(dto.adminUrl);
    if (dto.expiryDate !== undefined) record.expiryDate = this.optionalText(dto.expiryDate);
    if (dto.status !== undefined) record.status = dto.status;
    if (dto.links !== undefined) record.links = this.optionalText(dto.links);
    if (dto.purpose !== undefined) record.purpose = this.optionalText(dto.purpose);
    if (dto.dnsDetails !== undefined) record.dnsDetails = this.optionalText(dto.dnsDetails);
    if (dto.notes !== undefined) record.notes = this.optionalText(dto.notes);
    if (dto.clearSecret) record.secretCiphertext = null;
    else if (dto.secret !== undefined && dto.secret !== '') {
      record.secretCiphertext = this.secretVault.encrypt(dto.secret);
    }

    return this.toPublicRecord(await this.records.save(record));
  }

  async updateOrder(
    categoryValue: string,
    orderedIds: number[],
  ): Promise<{ ok: true }> {
    const category = this.normalizeCategory(categoryValue);
    await this.records.manager.transaction(async (manager) => {
      const currentRecords = await manager.find(DnsAddressRecord, {
        where: { category },
        select: ['id'],
      });
      const currentIds = new Set(currentRecords.map(({ id }) => id));
      if (
        orderedIds.length !== currentIds.size ||
        new Set(orderedIds).size !== orderedIds.length ||
        orderedIds.some((id) => !currentIds.has(id))
      ) {
        throw new BadRequestException(
          'The row order must include each current account exactly once.',
        );
      }

      for (const [sortOrder, id] of orderedIds.entries()) {
        await manager.update(
          DnsAddressRecord,
          { id, category },
          { sortOrder },
        );
      }
    });
    return { ok: true };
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
    return { secret: this.secretVault.decrypt(record.secretCiphertext) };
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

  private normalizeCategory(value?: string): DnsAddressCategory {
    if (!value) return 'dns';
    const category = DNS_ADDRESS_CATEGORIES.find((candidate) => candidate === value);
    if (!category) throw new BadRequestException('Select a valid account category.');
    return category;
  }

  private requiredSocialPlatform(
    category: DnsAddressCategory,
    value: string | null | undefined,
  ): string | null {
    const normalized = this.optionalText(value);
    if (category === 'social' && !normalized) {
      throw new BadRequestException('Social platform is required.');
    }
    return normalized;
  }

  private requiredWebsiteDomain(
    category: DnsAddressCategory,
    value: string | null | undefined,
  ): string | null {
    const normalized = this.optionalText(value);
    if (category === 'website' && !normalized) {
      throw new BadRequestException('Website domain is required.');
    }
    return normalized;
  }

  private optionalText(value?: string | null): string | null {
    return value?.trim() || null;
  }

  private normalizeEmail(
    category: DnsAddressCategory,
    value?: string | null,
  ): string | null {
    const email = this.optionalText(value);
    if (category === 'dns') {
      if (!email) throw new BadRequestException('Email address is required.');
      return email;
    }
    if (email && !isEmail(email)) {
      throw new BadRequestException('Email address must be valid.');
    }
    return email;
  }

}
