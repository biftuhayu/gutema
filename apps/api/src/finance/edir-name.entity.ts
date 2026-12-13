import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { decimal } from '../common/crud.service';

@Entity('edir_names')
export class EdirName {
  @PrimaryGeneratedColumn() id: number;
  @Column({ unique: true }) name: string;
  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true, transformer: decimal })
  defaultContributionAmount: number | null;
  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true, transformer: decimal })
  defaultSpecialContributionAmount: number | null;
  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true, transformer: decimal })
  defaultOverduePenaltyRate: number | null;
  @CreateDateColumn() createdAt: Date;
}
