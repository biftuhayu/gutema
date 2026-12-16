import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DnsAddressController } from './dns-address.controller';
import { DnsAddressRecord } from './dns-address.entity';
import { DnsAddressService } from './dns-address.service';
import { SecretVault } from '../common/secret-vault';

@Module({
  imports: [TypeOrmModule.forFeature([DnsAddressRecord])],
  controllers: [DnsAddressController],
  providers: [DnsAddressService, SecretVault],
})
export class DnsAddressModule {}
