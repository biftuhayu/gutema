import {
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  Column,
  UpdateDateColumn,
} from 'typeorm';
import type { DnsAddressCategory, DnsAddressStatus } from '@app/types';

@Entity('dns_address_records')
export class DnsAddressRecord {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar', length: 16, default: 'dns' })
  category: DnsAddressCategory;
  @Column({ type: 'varchar', length: 120 }) name: string;
  @Column({ type: 'varchar', length: 255, nullable: true }) email: string | null;
  @Column({ type: 'varchar', length: 120, nullable: true }) provider: string | null;
  @Column({ type: 'varchar', length: 80, nullable: true }) platform: string | null;
  @Column({ type: 'varchar', length: 120, nullable: true }) username: string | null;
  @Column({ type: 'varchar', length: 500, nullable: true }) profileUrl: string | null;
  @Column({ type: 'varchar', length: 253, nullable: true }) domain: string | null;
  @Column({ type: 'varchar', length: 120, nullable: true }) registrar: string | null;
  @Column({ type: 'varchar', length: 120, nullable: true }) hostingProvider: string | null;
  @Column({ type: 'varchar', length: 500, nullable: true }) adminUrl: string | null;
  @Column({ type: 'date', nullable: true }) expiryDate: string | null;
  @Column({ type: 'varchar', length: 24, default: 'active' }) status: DnsAddressStatus;
  @Column({ type: 'int', default: 0 }) sortOrder: number;
  @Column({ type: 'text', nullable: true }) links: string | null;
  @Column({ type: 'text', nullable: true }) purpose: string | null;
  @Column({ type: 'text', nullable: true }) dnsDetails: string | null;
  @Column({ type: 'text', nullable: true }) notes: string | null;
  @Column({ type: 'text', nullable: true, select: false })
  secretCiphertext: string | null;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}
