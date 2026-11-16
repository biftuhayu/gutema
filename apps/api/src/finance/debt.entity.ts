import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { decimal } from '../common/crud.service';
import { DebtPayment } from './debt-payment.entity';

export enum DebtDirection {
  Borrowed = 'borrowed',
  Lent = 'lent',
}

@Entity('debts')
export class Debt {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'enum', enum: DebtDirection }) direction: DebtDirection;
  @Column({ type: 'varchar', length: 120 }) title: string;
  @Column({ type: 'varchar', length: 120 }) counterparty: string;
  @Column({ type: 'decimal', precision: 12, scale: 2, transformer: decimal })
  principalAmount: number;
  @Column({ type: 'decimal', precision: 12, scale: 2, transformer: decimal })
  balance: number;
  @Column({
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    transformer: decimal,
  })
  annualInterestRate: number | null;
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
