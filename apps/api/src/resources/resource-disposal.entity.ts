import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity('resource_disposals')
export class ResourceDisposal {
  @PrimaryColumn({ type: 'varchar', length: 64 }) resourceTable: string;
  @PrimaryColumn({ type: 'int' }) resourceId: number;
  @Column({ type: 'int' }) markedById: number;
  @CreateDateColumn() createdAt: Date;
}
