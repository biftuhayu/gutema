import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { decimal } from '../common/crud.service';
import { SavingsDatePrecision } from './savings-contribution.entity';

@Entity('other_savings')
export class OtherSaving {
  @PrimaryGeneratedColumn() id: number;
  @Column() name: string;
  @Column({ type: 'decimal', precision: 12, scale: 2, transformer: decimal }) amount: number;
  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true, transformer: decimal })
  specialContributionAmount: number | null;
  @Column({ type: 'varchar', nullable: true }) description: string | null;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @Column({ default: '' }) createdBy: string;
  @Column({ type: 'date', nullable: true }) date: string | null;
  @Column({ type: 'enum', enum: SavingsDatePrecision, nullable: true }) datePrecision: SavingsDatePrecision | null;
  @CreateDateColumn() createdAt: Date;
}
