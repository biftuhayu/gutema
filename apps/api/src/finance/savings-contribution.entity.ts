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
import { SavingsGoal } from './savings-goal.entity';

export enum SavingsDatePrecision {
  Day = 'day',
  Month = 'month',
  Year = 'year',
}

@Entity('savings_contributions')
@Index(['savingsGoalId', 'date'])
export class SavingsContribution {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'int' }) savingsGoalId: number;
  @ManyToOne(() => SavingsGoal, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'savingsGoalId' })
  savingsGoal: Relation<SavingsGoal>;
  @Column({ type: 'decimal', precision: 12, scale: 2, transformer: decimal })
  amount: number;
  @Column({ type: 'date' }) date: string;
  @Column({ type: 'enum', enum: SavingsDatePrecision, default: SavingsDatePrecision.Day })
  datePrecision: SavingsDatePrecision;
  @CreateDateColumn() createdAt: Date;
}
