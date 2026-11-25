import { Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { ResourceTableName } from '../resources/resource-tables.service';
import { Tour } from './tour.entity';

@Entity('tour_resources')
export class TourResource {
  @PrimaryColumn({ type: 'int' }) toursId: number;
  @PrimaryColumn({ type: 'varchar', length: 32 }) resourceTable: ResourceTableName;
  @PrimaryColumn({ type: 'int' }) resourcesId: number;

  @ManyToOne(() => Tour, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'toursId', referencedColumnName: 'id' })
  tour: Tour;
}
