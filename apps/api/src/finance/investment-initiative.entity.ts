import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { decimal } from '../common/crud.service';

export enum InvestmentType {
  Business = 'business',
  Agriculture = 'agriculture',
  RealEstate = 'real_estate',
  Stocks = 'stocks',
  Bonds = 'bonds',
  Plc = 'plc',
  Cooperative = 'cooperative',
  Energy = 'energy',
  ImportExport = 'import_export',
  Financial = 'financial',
  Other = 'other',
}

export enum InvestmentStatus {
  Planned = 'planned',
  Active = 'active',
  Paused = 'paused',
  Exited = 'exited',
}

@Entity('investment_initiatives')
export class InvestmentInitiative {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar', length: 120 }) title: string;
  @Column({ type: 'enum', enum: InvestmentType }) type: InvestmentType;
  @Column({ type: 'varchar', length: 120, nullable: true })
  provider: string | null;
  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: decimal,
  })
  investedAmount: number;
  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: decimal,
  })
  currentValue: number;
  @Column({ type: 'date' }) startDate: string;
  @Column({ type: 'date', nullable: true }) targetDate: string | null;
  @Column({
    type: 'enum',
    enum: InvestmentStatus,
    default: InvestmentStatus.Active,
  })
  status: InvestmentStatus;
  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @Column({ default: '' }) createdBy: string;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}
