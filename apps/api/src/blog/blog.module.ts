import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PostsController, PublicBlogController } from './blog.controller';
import { BlogService } from './blog.service';
import { Post } from './post.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Post])],
  controllers: [PublicBlogController, PostsController],
  providers: [BlogService],
})
export class BlogModule {}
