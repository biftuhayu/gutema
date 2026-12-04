import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import type { SliderPhotoFitMode } from '@app/types';

@Entity('posts')
export class Post {
  @PrimaryGeneratedColumn() id: number;
  @Column() title: string;
  @Column({ unique: true }) slug: string;
  @Column({ default: '' }) excerpt: string;
  @Column({ type: 'text' }) content: string;
  @Column({ default: false }) published: boolean;
  @Column({ type: 'longblob', nullable: true, select: false }) sliderPhoto: Buffer | null;
  @Column({ type: 'varchar', length: 32, nullable: true, select: false }) sliderPhotoMimeType: string | null;
  @Column({ type: 'varchar', length: 160, nullable: true, select: false }) sliderPhotoTitle: string | null;
  @Column({ type: 'text', nullable: true, select: false }) sliderPhotoDescription: string | null;
  @Column({ type: 'int', default: 50, select: false }) sliderPhotoCropX: number;
  @Column({ type: 'int', default: 50, select: false }) sliderPhotoCropY: number;
  @Column({ type: 'int', default: 0, select: false }) sliderPhotoRotation: number;
  @Column({ type: 'varchar', length: 8, default: 'fit', select: false }) sliderPhotoFitMode: SliderPhotoFitMode;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @Column({ default: '' }) authorName: string;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}
