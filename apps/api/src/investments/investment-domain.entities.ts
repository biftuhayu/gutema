import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { decimal } from '../common/crud.service';
import { User } from '../users/user.entity';

export enum ProjectStatus {
  Planned = 'planned',
  Active = 'active',
  Paused = 'paused',
  Completed = 'completed',
  Cancelled = 'cancelled',
}

export enum InvestmentStatus {
  Active = 'active',
  Paused = 'paused',
  Exited = 'exited',
}

export enum InvestmentTransactionType {
  Contribution = 'contribution',
  Withdrawal = 'withdrawal',
}

export enum AssetStatus {
  Active = 'active',
  Disposed = 'disposed',
  WrittenOff = 'written_off',
}

export enum InvestmentReturnType {
  Dividend = 'dividend',
  Interest = 'interest',
  CapitalGain = 'capital_gain',
  Other = 'other',
}

export enum RiskStatus {
  Open = 'open',
  Mitigating = 'mitigating',
  Accepted = 'accepted',
  Closed = 'closed',
}

@Entity('investors')
export class Investor {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'int', nullable: true, unique: true }) userId: number | null;
  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'userId' })
  user: User | null;
  @Column({ type: 'varchar', length: 500, nullable: true })
  notes: string | null;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}

@Entity('investment_types')
export class InvestmentTypeRecord {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar', length: 40, unique: true }) code: string;
  @Column({ type: 'varchar', length: 80 }) name: string;
  @Column({ type: 'varchar', length: 255, nullable: true })
  description: string | null;
  @Column({ default: true }) active: boolean;
  @Column({ type: 'int', default: 0 }) sortOrder: number;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}

@Entity('investment_projects')
export class InvestmentProject {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar', length: 120 }) name: string;
  @Column({ type: 'int' }) investmentTypeId: number;
  @ManyToOne(() => InvestmentTypeRecord, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'investmentTypeId' })
  investmentType: InvestmentTypeRecord;
  @Column({ type: 'varchar', length: 160, nullable: true })
  location: string | null;
  @Column({ type: 'date' }) startDate: string;
  @Column({ type: 'date', nullable: true }) targetDate: string | null;
  @Column({ type: 'enum', enum: ProjectStatus, default: ProjectStatus.Planned })
  status: ProjectStatus;
  @Column({ type: 'varchar', length: 1000, nullable: true })
  description: string | null;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}

@Entity('investments')
export class Investment {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'int' }) projectId: number;
  @ManyToOne(() => InvestmentProject, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'projectId' })
  project: InvestmentProject;
  @Column({ type: 'int', nullable: true }) investorId: number | null;
  @ManyToOne(() => Investor, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'investorId' })
  investor: Investor | null;
  @Column({
    type: 'decimal',
    precision: 14,
    scale: 2,
    transformer: decimal,
    default: 0,
  })
  principalBalance: number;
  @Column({
    type: 'decimal',
    precision: 14,
    scale: 2,
    transformer: decimal,
    default: 0,
  })
  currentValue: number;
  @Column({ type: 'varchar', length: 3, default: 'ETB' }) currency: string;
  @Column({ type: 'date' }) startDate: string;
  @Column({ type: 'enum', enum: InvestmentStatus, default: InvestmentStatus.Active })
  status: InvestmentStatus;
  @Column({ type: 'varchar', length: 1000, nullable: true })
  notes: string | null;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}

@Entity('investment_transactions')
export class InvestmentTransaction {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'int' }) investmentId: number;
  @ManyToOne(() => Investment, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'investmentId' })
  investment: Investment;
  @Column({ type: 'enum', enum: InvestmentTransactionType })
  type: InvestmentTransactionType;
  @Column({ type: 'decimal', precision: 14, scale: 2, transformer: decimal })
  amount: number;
  @Column({ type: 'date' }) date: string;
  @Column({ type: 'varchar', length: 500, nullable: true })
  note: string | null;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @CreateDateColumn() createdAt: Date;
}

@Entity('project_expenses')
export class ProjectExpense {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'int' }) projectId: number;
  @ManyToOne(() => InvestmentProject, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'projectId' })
  project: InvestmentProject;
  @Column({ type: 'varchar', length: 120 }) title: string;
  @Column({ type: 'varchar', length: 80, nullable: true }) category: string | null;
  @Column({ type: 'decimal', precision: 14, scale: 2, transformer: decimal })
  amount: number;
  @Column({ type: 'date' }) date: string;
  @Column({ type: 'varchar', length: 120, nullable: true }) payee: string | null;
  @Column({ type: 'varchar', length: 500, nullable: true }) notes: string | null;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @CreateDateColumn() createdAt: Date;
}

@Entity('project_revenues')
export class ProjectRevenue {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'int' }) projectId: number;
  @ManyToOne(() => InvestmentProject, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'projectId' })
  project: InvestmentProject;
  @Column({ type: 'varchar', length: 120 }) title: string;
  @Column({ type: 'varchar', length: 80, nullable: true }) category: string | null;
  @Column({ type: 'decimal', precision: 14, scale: 2, transformer: decimal })
  amount: number;
  @Column({ type: 'date' }) date: string;
  @Column({ type: 'varchar', length: 120, nullable: true }) source: string | null;
  @Column({ type: 'varchar', length: 500, nullable: true }) notes: string | null;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @CreateDateColumn() createdAt: Date;
}

@Entity('investment_assets')
export class InvestmentAsset {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'int' }) projectId: number;
  @ManyToOne(() => InvestmentProject, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'projectId' })
  project: InvestmentProject;
  @Column({ type: 'varchar', length: 120 }) name: string;
  @Column({ type: 'varchar', length: 80, nullable: true }) category: string | null;
  @Column({ type: 'date' }) purchaseDate: string;
  @Column({ type: 'decimal', precision: 14, scale: 2, transformer: decimal })
  purchaseValue: number;
  @Column({ type: 'decimal', precision: 14, scale: 2, transformer: decimal })
  currentValue: number;
  @Column({ type: 'enum', enum: AssetStatus, default: AssetStatus.Active })
  status: AssetStatus;
  @Column({ type: 'varchar', length: 500, nullable: true }) notes: string | null;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @CreateDateColumn() createdAt: Date;
}

@Entity('investment_returns')
export class InvestmentReturn {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'int' }) investmentId: number;
  @ManyToOne(() => Investment, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'investmentId' })
  investment: Investment;
  @Column({ type: 'enum', enum: InvestmentReturnType })
  type: InvestmentReturnType;
  @Column({ type: 'decimal', precision: 14, scale: 2, transformer: decimal })
  amount: number;
  @Column({ type: 'date' }) date: string;
  @Column({ type: 'varchar', length: 500, nullable: true }) notes: string | null;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @CreateDateColumn() createdAt: Date;
}

@Entity('risk_assessments')
export class RiskAssessment {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'int' }) projectId: number;
  @ManyToOne(() => InvestmentProject, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'projectId' })
  project: InvestmentProject;
  @Column({ type: 'varchar', length: 120 }) title: string;
  @Column({ type: 'varchar', length: 80, nullable: true }) category: string | null;
  @Column({ type: 'tinyint', unsigned: true }) likelihood: number;
  @Column({ type: 'tinyint', unsigned: true }) impact: number;
  @Column({ type: 'varchar', length: 1000, nullable: true })
  mitigation: string | null;
  @Column({ type: 'enum', enum: RiskStatus, default: RiskStatus.Open })
  status: RiskStatus;
  @Column({ type: 'date', nullable: true }) reviewDate: string | null;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}

@Entity('reports')
export class InvestmentReport {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar', length: 120 }) title: string;
  @Column({ type: 'varchar', length: 40 }) reportType: string;
  @Column({ type: 'date', nullable: true }) periodStart: string | null;
  @Column({ type: 'date', nullable: true }) periodEnd: string | null;
  @Column({ type: 'json' }) data: Record<string, unknown>;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @CreateDateColumn() createdAt: Date;
}
