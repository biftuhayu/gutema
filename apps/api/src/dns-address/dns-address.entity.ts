import {
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  Column,
  UpdateDateColumn,
} from 'typeorm';
import type { DnsAddressStatus } from '@app/types';

@Entity('dns_address_records')
export class DnsAddressRecord {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar', length: 120 }) name: string;
  @Column({ type: 'varchar', length: 255, nullable: true }) email: string | null;
  @Column({ type: 'varchar', length: 120, nullable: true }) provider: string | null;
  @Column({ type: 'varchar', length: 24, default: 'active' }) status: DnsAddressStatus;
  @Column({ type: 'text', nullable: true }) links: string | null;
  @Column({ type: 'text', nullable: true }) purpose: string | null;
  @Column({ type: 'text', nullable: true }) dnsDetails: string | null;
  @Column({ type: 'text', nullable: true }) notes: string | null;
  @Column({ type: 'text', nullable: true, select: false })
  secretCiphertext: string | null;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}
