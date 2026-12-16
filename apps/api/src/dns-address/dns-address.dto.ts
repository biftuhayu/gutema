import { OmitType, PartialType } from '@nestjs/mapped-types';
import {
  IsDateString,
  IsBoolean,
  IsDefined,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  DNS_ADDRESS_CATEGORIES,
  DNS_ADDRESS_STATUSES,
  type DnsAddressCategory,
  type DnsAddressStatus,
} from '@app/types';

export class CreateDnsAddressDto {
  @IsOptional() @IsIn(DNS_ADDRESS_CATEGORIES) category?: DnsAddressCategory;
  @IsString() @MinLength(1) @MaxLength(120) name: string;
  @IsOptional() @IsEmail() @MaxLength(255) email?: string | null;
  @IsOptional() @IsString() @MaxLength(120) provider?: string | null;
  @IsOptional() @IsString() @MaxLength(80) platform?: string | null;
  @IsOptional() @IsString() @MaxLength(120) username?: string | null;
  @IsOptional() @IsString() @MaxLength(500) profileUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(253) domain?: string | null;
  @IsOptional() @IsString() @MaxLength(120) registrar?: string | null;
  @IsOptional() @IsString() @MaxLength(120) hostingProvider?: string | null;
  @IsOptional() @IsString() @MaxLength(500) adminUrl?: string | null;
  @IsOptional() @IsDateString() expiryDate?: string | null;
  @IsDefined() @IsIn(DNS_ADDRESS_STATUSES) status: DnsAddressStatus;
  @IsOptional() @IsString() @MaxLength(5000) links?: string | null;
  @IsOptional() @IsString() @MaxLength(7001) purpose?: string | null;
  @IsOptional() @IsString() @MaxLength(5000) dnsDetails?: string | null;
  @IsOptional() @IsString() @MaxLength(2000) notes?: string | null;
  @IsOptional() @IsString() @MaxLength(2048) secret?: string;
}

export class UpdateDnsAddressDto extends PartialType(
  OmitType(CreateDnsAddressDto, ['category'] as const),
) {
  @IsOptional() @IsBoolean() clearSecret?: boolean;
}
