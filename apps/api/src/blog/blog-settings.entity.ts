import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('blog_settings')
export class BlogSettings {
  @PrimaryColumn({ type: 'int' }) id: number;
  @Column({ default: 'News and travel notes' }) title: string;
  @Column({ type: 'text' }) description: string;
}
