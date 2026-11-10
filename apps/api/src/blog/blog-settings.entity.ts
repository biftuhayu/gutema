import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('blog_settings')
export class BlogSettings {
  @PrimaryColumn({ type: 'int' }) id: number;
  @Column({ default: 'News and travel notes' }) title: string;
  @Column({ type: 'text' }) description: string;
  @Column({ type: 'text', nullable: true }) sliderPostIds: string | null;
  @Column({ type: 'longblob', nullable: true, select: false }) siteLogo: Buffer | null;
  @Column({ type: 'varchar', length: 32, nullable: true, select: false }) siteLogoMimeType: string | null;
  @Column({ type: 'longblob', nullable: true, select: false }) siteFavicon: Buffer | null;
  @Column({ type: 'longblob', nullable: true, select: false }) siteAppleIcon: Buffer | null;
}
