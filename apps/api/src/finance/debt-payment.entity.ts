import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Relation,
} from 'typeorm';
import { decimal } from '../common/crud.service';
import { Debt } from './debt.entity';

@Entity('debt_payments')
@Index('IDX_debt_payments_debt_id', ['debtId'])
@Index('UQ_debt_payments_edir_saving_debt', ['edirSavingId', 'debtId'], {
  unique: true,
})
export class DebtPayment {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'int' }) debtId: number;
  @ManyToOne(() => Debt, (debt) => debt.payments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'debtId' })
  debt: Relation<Debt>;
  @Column({ type: 'int', nullable: true }) edirSavingId: number | null;
  @Column({ type: 'decimal', precision: 14, scale: 2, transformer: decimal })
  amount: number;
  @Column({ type: 'date' }) date: string;
  @Column({ type: 'varchar', length: 500, nullable: true }) note: string | null;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @Column({ default: '' }) createdBy: string;
  @CreateDateColumn() createdAt: Date;
}
