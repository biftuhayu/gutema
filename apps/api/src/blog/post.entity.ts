import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('posts')
export class Post {
  @PrimaryGeneratedColumn() id: number;
  @Column() title: string;
  @Column({ unique: true }) slug: string;
  @Column({ default: '' }) excerpt: string;
  @Column({ type: 'text' }) content: string;
  @Column({ default: false }) published: boolean;
  @Column({ type: 'int', nullable: true }) createdById: number | null;
  @Column({ default: '' }) authorName: string;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}
