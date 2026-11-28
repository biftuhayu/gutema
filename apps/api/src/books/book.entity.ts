import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { decimal } from '../common/crud.service';

@Entity({ name: 'book' })
export class Book {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar', length: 255 }) title: string;
  @Column({ type: 'varchar', length: 255 }) author: string;
  @Column({ type: 'varchar', length: 30, nullable: true }) isbn: string | null;
  @Column({ type: 'varchar', length: 255, nullable: true }) publisher: string | null;
  @Column({ type: 'varchar', length: 100, nullable: true }) category: string | null;
  @Column({ type: 'int', nullable: true }) publishedYear: number | null;
  @Column({ name: 'bought_date', type: 'date', nullable: true }) boughtDate: string | null;
  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true, transformer: decimal }) price: number | null;
  @Column({ type: 'int', default: 1 }) quantity: number;
  @Column({ type: 'text', nullable: true }) notes: string | null;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}
