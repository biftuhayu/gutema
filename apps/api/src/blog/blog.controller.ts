import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Req } from '@nestjs/common';
import { Public, Roles } from '../common/decorators';
import { Role } from '../common/roles';
import { CreatePostDto, UpdatePostDto } from './blog.dto';
import { BlogService } from './blog.service';

/** Visible to everyone, no login. */
@Controller('blog')
export class PublicBlogController {
  constructor(private blog: BlogService) {}
  @Public() @Get() list() { return this.blog.listPublished(); }
  @Public() @Get(':slug') one(@Param('slug') slug: string) { return this.blog.getPublished(slug); }
}

/** Manage posts (logged in). */
@Controller('posts')
export class PostsController {
  constructor(private blog: BlogService) {}
  @Get() list() { return this.blog.listAll(); }
  @Post() @Roles(Role.Admin, Role.Operator)
  create(@Body() dto: CreatePostDto, @Req() req: any) { return this.blog.createPost(dto, req.user.name); }
  @Patch(':id') @Roles(Role.Admin, Role.Operator)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePostDto) { return this.blog.update(id, dto); }
  @Delete(':id') @Roles(Role.Admin)
  remove(@Param('id', ParseIntPipe) id: number) { return this.blog.remove(id); }
}
