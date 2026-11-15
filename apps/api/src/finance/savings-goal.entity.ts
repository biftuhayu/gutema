import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { decimal } from '../common/crud.service';

export enum SavingsAccountStatus {
  Open = 'open',
  Closed = 'closed',
}

export enum SavingsLogoFit {
  Contain = 'contain',
  Cover = 'cover',
}

export enum SavingsLogoScale {
  Small = 'small',
  Normal = 'normal',
  Large = 'large',
}

@Entity('savings_goals')
export class SavingsGoal {
  @PrimaryGeneratedColumn() id: number;
  @Column() name: string;
  @Column({ type: 'varchar', nullable: true }) bankName: string | null;
  @Column({ type: 'varchar', nullable: true }) accountNumber: string | null;
  @Column({ type: 'varchar', default: SavingsAccountStatus.Open }) accountStatus: SavingsAccountStatus;
  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true, transformer: decimal }) targetAmount: number | null;
  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0, transformer: decimal }) currentAmount: number;
  @Column({ type: 'date', nullable: true }) targetDate: string | null;
  @Column({ type: 'varchar', nullable: true }) description: string | null;
  @Column({ type: 'longblob', nullable: true, select: false }) logo: Buffer | null;
  @Column({ type: 'varchar', length: 32, nullable: true, select: false }) logoMimeType: string | null;
  @Column({ type: 'varchar', length: 16, default: SavingsLogoFit.Contain }) logoFit: SavingsLogoFit;
  @Column({ type: 'varchar', length: 16, default: SavingsLogoScale.Normal }) logoScale: SavingsLogoScale;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @Column({ default: '' }) createdBy: string;
  @CreateDateColumn() createdAt: Date;
}
