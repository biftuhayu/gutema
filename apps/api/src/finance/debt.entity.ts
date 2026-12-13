import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { decimal } from '../common/crud.service';
import { DebtPayment } from './debt-payment.entity';

export enum DebtDirection {
  Borrowed = 'borrowed',
  Lent = 'lent',
}

export enum DebtSource {
  Wallet = 'wallet',
  Bank = 'bank',
  People = 'people',
  Organization = 'organization',
  MissedContribution = 'missed_contribution',
}

@Index(
  'UQ_debts_missed_contribution_month',
  ['source', 'edirNameId', 'contributionMonth'],
  { unique: true },
)
@Entity('debts')
export class Debt {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'enum', enum: DebtDirection }) direction: DebtDirection;
  @Column({ type: 'enum', enum: DebtSource, nullable: true })
  source: DebtSource | null;
  @Column({ type: 'int', nullable: true }) edirNameId: number | null;
  @Column({ type: 'varchar', length: 7, nullable: true })
  contributionMonth: string | null;
  @Column({ type: 'varchar', length: 120 }) title: string;
  @Column({ type: 'varchar', length: 120 }) counterparty: string;
  @Column({ type: 'decimal', precision: 12, scale: 2, transformer: decimal })
  principalAmount: number;
  @Column({ type: 'decimal', precision: 14, scale: 2, transformer: decimal })
  balance: number;
  @Column({
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    transformer: decimal,
  })
  annualInterestRate: number | null;
  @Column({ type: 'datetime', nullable: true })
  overduePenaltyAppliedAt: Date | null;
  @Column({ type: 'date' }) startDate: string;
  @Column({ type: 'date', nullable: true }) dueDate: string | null;
  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @Column({ default: '' }) createdBy: string;
  @CreateDateColumn() createdAt: Date;
  @OneToMany(() => DebtPayment, (payment) => payment.debt)
  payments: DebtPayment[];
}
