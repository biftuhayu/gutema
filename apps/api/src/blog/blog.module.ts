import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PostsController, PublishedPostsController } from './blog.controller';
import { BlogService } from './blog.service';
import { BlogSettings } from './blog-settings.entity';
import { BlogSliderPhoto } from './blog-slider-photo.entity';
import { BlogPostComment } from './blog-post-comment.entity';
import { BlogPostReaction } from './blog-post-reaction.entity';
import { Post } from './post.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Post, BlogSettings, BlogSliderPhoto, BlogPostComment, BlogPostReaction])],
  controllers: [PublishedPostsController, PostsController],
  providers: [BlogService],
})
export class BlogModule {}
