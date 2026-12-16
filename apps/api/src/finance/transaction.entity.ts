import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Relation } from 'typeorm';
import { decimal } from '../common/crud.service';
import { Tour } from '../tours/tour.entity';

export enum TxType { Income = 'income', Expense = 'expense' }

@Entity('transactions')
@Index('IDX_transactions_type_date', ['type', 'date'])
export class Transaction {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'enum', enum: TxType }) type: TxType;
  @Column() category: string;
  @Column({ type: 'decimal', precision: 12, scale: 2, transformer: decimal }) amount: number;
  @Column({ type: 'varchar', nullable: true }) description: string | null;
  @Column({ type: 'date' }) date: string;
  @Column({ type: 'varchar', length: 160, nullable: true }) todayAt: string | null;
  @Column({ type: 'int', nullable: true }) tourId: number | null;
  @ManyToOne(() => Tour, (t) => t.transactions, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'tourId' })
  tour: Relation<Tour> | null;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @Column({ default: '' }) createdBy: string;
  @CreateDateColumn() createdAt: Date;
}
