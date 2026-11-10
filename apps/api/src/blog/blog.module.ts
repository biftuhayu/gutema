import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PostsController, PublishedPostsController } from './blog.controller';
import { BlogService } from './blog.service';
import { BlogSettings } from './blog-settings.entity';
import { BlogSliderPhoto } from './blog-slider-photo.entity';
import { Post } from './post.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Post, BlogSettings, BlogSliderPhoto])],
  controllers: [PublishedPostsController, PostsController],
  providers: [BlogService],
})
export class BlogModule {}
