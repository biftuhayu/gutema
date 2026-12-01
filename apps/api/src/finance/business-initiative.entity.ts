import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { decimal } from '../common/crud.service';

export enum BusinessSector {
  Retail = 'retail',
  Agriculture = 'agriculture',
  Services = 'services',
  Manufacturing = 'manufacturing',
  Transport = 'transport',
  Hospitality = 'hospitality',
  Technology = 'technology',
  Other = 'other',
}

export enum BusinessStatus {
  Planned = 'planned',
  Active = 'active',
  Paused = 'paused',
  Closed = 'closed',
}

@Entity('business_initiatives')
export class BusinessInitiative {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar', length: 120 }) title: string;
  @Column({ type: 'enum', enum: BusinessSector }) sector: BusinessSector;
  @Column({ type: 'varchar', length: 160, nullable: true })
  location: string | null;
  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: decimal,
  })
  capitalInvested: number;
  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: decimal,
  })
  revenueToDate: number;
  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: decimal,
  })
  operatingCosts: number;
  @Column({ type: 'date' }) startDate: string;
  @Column({
    type: 'enum',
    enum: BusinessStatus,
    default: BusinessStatus.Planned,
  })
  status: BusinessStatus;
  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @Column({ default: '' }) createdBy: string;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}
