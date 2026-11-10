import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('blog_slider_photos')
export class BlogSliderPhoto {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'longblob', select: false }) image: Buffer;
  @Column({ type: 'varchar', length: 32 }) mimeType: string;
  @Column({ type: 'varchar', length: 160 }) title: string;
  @Column({ type: 'text' }) description: string;
  @Column({ type: 'int', default: 50 }) cropX: number;
  @Column({ type: 'int', default: 50 }) cropY: number;
  @Column({ type: 'int', default: 0 }) rotation: number;
  @CreateDateColumn() createdAt: Date;
}
