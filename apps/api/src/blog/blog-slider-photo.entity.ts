import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import type { SliderPhotoFitMode } from '@app/types';

export type SliderAudience = 'homepage' | 'dashboard';

@Entity('blog_slider_photos')
export class BlogSliderPhoto {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'longblob', select: false }) image: Buffer;
  @Column({ type: 'varchar', length: 32 }) mimeType: string;
  @Column({ type: 'varchar', length: 160 }) title: string;
  @Column({ type: 'text' }) description: string;
  @Column({ type: 'varchar', length: 16, default: 'homepage' }) audience: SliderAudience;
  @Column({ type: 'int', default: 50 }) cropX: number;
  @Column({ type: 'int', default: 50 }) cropY: number;
  @Column({ type: 'int', default: 0 }) rotation: number;
  @Column({ type: 'varchar', length: 8, default: 'fit' }) fitMode: SliderPhotoFitMode;
  @Column({ type: 'boolean', default: false }) isPinned: boolean;
  @CreateDateColumn() createdAt: Date;
}
