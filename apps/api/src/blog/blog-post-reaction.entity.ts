import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('blog_post_reactions')
@Index(['postId', 'userId'], { unique: true })
export class BlogPostReaction {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'int' }) postId: number;
  @Column({ type: 'int' }) userId: number;
  @Column({ type: 'varchar', length: 12 }) reaction: 'like' | 'love' | 'dislike' | 'emoji';
  @Column({ type: 'varchar', length: 16, nullable: true }) emoji: string | null;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}
