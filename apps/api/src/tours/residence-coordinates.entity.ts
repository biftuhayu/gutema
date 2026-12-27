import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import type { ResidencePeriod } from '@app/types';

@Entity('user_residence_coordinates')
export class ResidenceCoordinates {
  @PrimaryColumn({ type: 'int' }) userId: number;
  @Column({ type: 'json' }) periods: ResidencePeriod[];
  @UpdateDateColumn() updatedAt: Date;
}
