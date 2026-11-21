import { Column, Entity, JoinTable, ManyToMany, PrimaryGeneratedColumn } from 'typeorm';
import { decimal } from '../common/crud.service';

export enum VisitedDatePrecision {
  Day = 'day',
  Month = 'month',
  Year = 'year',
}

@Entity('visited_places')
export class VisitedPlace {
  @PrimaryGeneratedColumn() id: number;
  @Column({ length: 160 }) name: string;
  @Column({ type: 'varchar', length: 255, nullable: true }) location: string | null;
  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true, transformer: decimal }) latitude: number | null;
  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true, transformer: decimal }) longitude: number | null;
  @Column({ type: 'text', nullable: true }) description: string | null;
  @Column({ type: 'varchar', length: 10, nullable: true }) visitedDate: string | null;
  @Column({ type: 'enum', enum: VisitedDatePrecision, nullable: true }) visitedDatePrecision: VisitedDatePrecision | null;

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
