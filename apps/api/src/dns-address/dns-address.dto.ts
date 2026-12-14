import { PartialType } from '@nestjs/mapped-types';
import {
  IsBoolean,
  IsDefined,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { DNS_ADDRESS_STATUSES, type DnsAddressStatus } from '@app/types';

export class CreateDnsAddressDto {
  @IsString() @MinLength(1) @MaxLength(120) name: string;
  @IsEmail() @MaxLength(255) email: string;
  @IsOptional() @IsString() @MaxLength(120) provider?: string | null;
  @IsDefined() @IsIn(DNS_ADDRESS_STATUSES) status: DnsAddressStatus;
  @IsOptional() @IsString() @MaxLength(5000) links?: string | null;
  @IsOptional() @IsString() @MaxLength(7001) purpose?: string | null;
  @IsOptional() @IsString() @MaxLength(5000) dnsDetails?: string | null;
  @IsOptional() @IsString() @MaxLength(2000) notes?: string | null;
  @IsOptional() @IsString() @MaxLength(2048) secret?: string;
}

export class UpdateDnsAddressDto extends PartialType(CreateDnsAddressDto) {
  @IsOptional() @IsBoolean() clearSecret?: boolean;
}
