import { Column, Entity, PrimaryColumn } from 'typeorm';

export type CustomSocialLink = { name: string; url: string };

@Entity('blog_settings')
export class BlogSettings {
  @PrimaryColumn({ type: 'int' }) id: number;
  @Column({ default: 'News and travel notes' }) title: string;
  @Column({ type: 'text' }) description: string;
  @Column({ type: 'varchar', length: 255, nullable: true, default: 'https://t.me/Gutema_Wendimu' }) telegramUrl: string | null;
  @Column({ type: 'varchar', length: 255, nullable: true }) whatsappUrl: string | null;
  @Column({ type: 'varchar', length: 255, nullable: true }) linkedinUrl: string | null;
  @Column({ type: 'varchar', length: 255, nullable: true }) facebookUrl: string | null;
  @Column({ type: 'varchar', length: 255, nullable: true }) instagramUrl: string | null;
  @Column({ type: 'varchar', length: 255, nullable: true }) wechatUrl: string | null;
  @Column({ type: 'varchar', length: 255, nullable: true }) youtubeUrl: string | null;
  @Column({ type: 'varchar', length: 255, nullable: true }) tiktokUrl: string | null;
  @Column({ type: 'varchar', length: 255, nullable: true }) xUrl: string | null;
  @Column({ type: 'simple-json', nullable: true }) customSocialLinks: CustomSocialLink[] | null;
  @Column({ type: 'text', nullable: true }) sliderPostIds: string | null;
  @Column({ type: 'text', nullable: true }) sliderOrder: string | null;
  @Column({ type: 'longblob', nullable: true, select: false }) siteLogo: Buffer | null;
  @Column({ type: 'varchar', length: 32, nullable: true, select: false }) siteLogoMimeType: string | null;
  @Column({ type: 'longblob', nullable: true, select: false }) siteFavicon: Buffer | null;
  @Column({ type: 'longblob', nullable: true, select: false }) siteAppleIcon: Buffer | null;
}
