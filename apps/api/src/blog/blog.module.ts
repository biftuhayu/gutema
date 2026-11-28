import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PostsController, PublishedPostsController } from './blog.controller';
import { BlogService } from './blog.service';
import { BlogSettings } from './blog-settings.entity';
import { BlogSliderPhoto } from './blog-slider-photo.entity';
import { BlogPostComment } from './blog-post-comment.entity';
import { BlogPostReaction } from './blog-post-reaction.entity';
import { Post } from './post.entity';
import { BlogIdea } from './blog-idea.entity';
import { BlogIdeasController } from './blog-ideas.controller';
import { BlogIdeasService } from './blog-ideas.service';

@Module({
  imports: [TypeOrmModule.forFeature([Post, BlogSettings, BlogSliderPhoto, BlogPostComment, BlogPostReaction, BlogIdea])],
  controllers: [PublishedPostsController, PostsController, BlogIdeasController],
  providers: [BlogService, BlogIdeasService],
})
export class BlogModule {}
