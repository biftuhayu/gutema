import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Relation } from 'typeorm';
import { decimal } from '../common/crud.service';
import { Tour } from '../tours/tour.entity';
import { OtherSaving } from './other-saving.entity';

export enum TxType { Income = 'income', Expense = 'expense' }
export type EdirContributionKind = 'contribution' | 'special';

@Entity('transactions')
@Index('IDX_transactions_type_date', ['type', 'date'])
@Index('UQ_transactions_edir_source', ['edirSavingId', 'edirContributionKind'], { unique: true })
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
  @Column({ type: 'int', nullable: true }) edirSavingId: number | null;
  @Column({ type: 'varchar', length: 20, nullable: true })
  edirContributionKind: EdirContributionKind | null;
  @ManyToOne(() => OtherSaving, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'edirSavingId',
    foreignKeyConstraintName: 'FK_transactions_edir_saving',
  })
  edirSaving: Relation<OtherSaving> | null;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @Column({ default: '' }) createdBy: string;
  @CreateDateColumn() createdAt: Date;
}
