import { Column, Entity, JoinTable, ManyToMany, PrimaryGeneratedColumn } from 'typeorm';
import type { VisitedPlaceCoordinate, VisitedPlaceTransportMethod } from '@app/types';
import { decimal } from '../common/crud.service';

@Entity('visited_places')
export class VisitedPlace {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'int', nullable: true }) userId: number | null;
  @Column({ length: 160 }) name: string;
  @Column({ type: 'varchar', length: 255, nullable: true }) location: string | null;
  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true, transformer: decimal }) latitude: number | null;
  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true, transformer: decimal }) longitude: number | null;
  @Column({ type: 'simple-json', nullable: true }) coordinates: VisitedPlaceCoordinate[] | null;
  @Column({ type: 'boolean', default: false }) stayedOvernight: boolean;
  @Column({ name: 'transportMethod', type: 'simple-json', nullable: true }) transportMethods: VisitedPlaceTransportMethod[] | null;
  @Column({ type: 'simple-json', nullable: true }) transportMethodCounts: Partial<Record<VisitedPlaceTransportMethod, number>> | null;
  @Column({ type: 'text', nullable: true }) description: string | null;
  @Column({ type: 'date', nullable: true }) startDate: string | null;
  @Column({ type: 'date', nullable: true }) endDate: string | null;
  @Column({ type: 'simple-json', nullable: true }) connectedResidenceNames: string[] | null;

  @ManyToMany(() => VisitedPlace, (place) => place.linkedFrom)
  @JoinTable({
    name: 'visited_place_links',
    joinColumn: { name: 'placeId', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'linkedPlaceId', referencedColumnName: 'id' },
  })
  linkedPlaces: VisitedPlace[];

  @ManyToMany(() => VisitedPlace, (place) => place.linkedPlaces)
  linkedFrom: VisitedPlace[];
}
