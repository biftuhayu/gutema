import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

export type ResourceLocationEntry = { name: string; ownerId: number | null };

@Entity('resource_location_settings')
export class ResourceLocationSettings {
  @PrimaryColumn({ type: 'tinyint' }) id: number;
  @Column({ type: 'json' }) locations: ResourceLocationEntry[];
  @UpdateDateColumn() updatedAt: Date;
}
