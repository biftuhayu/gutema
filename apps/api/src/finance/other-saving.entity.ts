import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { decimal } from '../common/crud.service';

@Entity('other_savings')
export class OtherSaving {
  @PrimaryGeneratedColumn() id: number;
  @Column() name: string;
  @Column({ type: 'decimal', precision: 12, scale: 2, transformer: decimal }) amount: number;
  @Column({ type: 'varchar', nullable: true }) description: string | null;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @Column({ default: '' }) createdBy: string;
  @CreateDateColumn() createdAt: Date;
}
