import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { decimal } from '../common/crud.service';

export enum ResourceType { Vehicle = 'vehicle', Equipment = 'equipment', Staff = 'staff', Room = 'room', Other = 'other' }
export enum ResourceStatus {
  Available = 'available',
  InUse = 'in_use',
  Maintenance = 'maintenance',
  New = 'new',
  Excellent = 'excellent',
  Good = 'good',
  FadedWorn = 'faded_worn',
  DamagedNeedsRepair = 'damaged_needs_repair',
  RetiredEndOfLife = 'retired_end_of_life',
}

@Entity({ name: 'resources-asanti', synchronize: false })
export class Resource {
  @PrimaryGeneratedColumn() id: number;
  @Column() name: string;
  @Column({ type: 'enum', enum: ResourceType, default: ResourceType.Other }) type: ResourceType;
  quantity: number;
  @Column({ type: 'varchar', length: 40, nullable: true }) unit: string | null;
  @Column({ type: 'enum', enum: ResourceStatus, default: ResourceStatus.Available }) status: ResourceStatus;
  @Column({ type: 'varchar', nullable: true }) location: string | null;
  @Column({ type: 'varchar', length: 40, nullable: true }) color: string | null;
  @Column({ type: 'date', nullable: true }) date: string | null;
  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0, transformer: decimal }) costPerDay: number;
  purchaseAmount: number;
  @Column({ type: 'text', nullable: true }) notes: string | null;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @CreateDateColumn() createdAt: Date;
}
