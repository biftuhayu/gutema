import { Column, CreateDateColumn, Entity, JoinTable, ManyToMany, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { decimal } from '../common/crud.service';
import { Transaction } from '../finance/transaction.entity';
import { Resource } from '../resources/resource.entity';

export enum TourStatus { Planned = 'planned', Ongoing = 'ongoing', Completed = 'completed', Cancelled = 'cancelled' }

@Entity('tours')
export class Tour {
  @PrimaryGeneratedColumn() id: number;
  @Column() name: string;
  @Column() destination: string;
  @Column({ type: 'date' }) startDate: string;
  @Column({ type: 'date' }) endDate: string;
  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0, transformer: decimal }) price: number;
  @Column({ type: 'int', default: 0 }) capacity: number;
  @Column({ type: 'enum', enum: TourStatus, default: TourStatus.Planned }) status: TourStatus;
  @Column({ type: 'text', nullable: true }) description: string | null;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @ManyToMany(() => Resource) @JoinTable({ name: 'tour_resources' }) resources: Resource[];
  @OneToMany(() => Transaction, (t) => t.tour) transactions: Transaction[];
  @CreateDateColumn() createdAt: Date;
}
