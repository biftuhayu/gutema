import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { decimal } from '../common/crud.service';

@Entity('savings_goals')
export class SavingsGoal {
  @PrimaryGeneratedColumn() id: number;
  @Column() name: string;
  @Column({ type: 'decimal', precision: 12, scale: 2, transformer: decimal }) targetAmount: number;
  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0, transformer: decimal }) currentAmount: number;
  @Column({ type: 'date', nullable: true }) targetDate: string | null;
  @Column({ type: 'varchar', nullable: true }) description: string | null;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @Column({ default: '' }) createdBy: string;
  @CreateDateColumn() createdAt: Date;
}
