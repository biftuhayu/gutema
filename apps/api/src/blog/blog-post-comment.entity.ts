import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('blog_post_comments')
@Index(['postId', 'createdAt'])
export class BlogPostComment {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'int' }) postId: number;
  @Column({ type: 'int' }) userId: number;
  @Column({ type: 'varchar', length: 120 }) authorName: string;
  @Column({ type: 'text' }) content: string;
  @Column({ type: 'longblob', nullable: true, select: false }) photo: Buffer | null;
  @Column({ type: 'varchar', length: 32, nullable: true, select: false }) photoMimeType: string | null;
  @CreateDateColumn() createdAt: Date;
  @Column({ type: 'datetime', nullable: true }) updatedAt: Date | null;
}
