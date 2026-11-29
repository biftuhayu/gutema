import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { decimal } from '../common/crud.service';
import { Transaction } from '../finance/transaction.entity';
import { TourResource } from './tour-resource.entity';

export enum TourStatus { Planned = 'planned', Ongoing = 'ongoing', Completed = 'completed', Cancelled = 'cancelled' }

@Entity('tours')
export class Tour {
  @PrimaryGeneratedColumn() id: number;
  @Column() name: string;
  @Column({ type: 'varchar', length: 255, default: '' }) departure: string;
  @Column() destination: string;
  @Column({ type: 'date' }) startDate: string;
  @Column({ type: 'date' }) endDate: string;
  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0, transformer: decimal }) price: number;
  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true, transformer: decimal }) profitOverride: number | null;
  @Column({ type: 'int', default: 0 }) capacity: number;
  @Column({ type: 'enum', enum: TourStatus, default: TourStatus.Planned }) status: TourStatus;
  @Column({ type: 'text', nullable: true }) description: string | null;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @OneToMany(() => TourResource, (resource) => resource.tour) resourceLinks: TourResource[];
  @OneToMany(() => Transaction, (t) => t.tour) transactions: Transaction[];
  @CreateDateColumn() createdAt: Date;
}
