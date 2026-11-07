import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Req } from '@nestjs/common';
import { Roles } from '../common/decorators';
import { Role } from '../common/roles';
import { CreatePostDto, UpdateBlogSettingsDto, UpdatePostDto } from './blog.dto';
import { BlogService } from './blog.service';

/** Published blog posts are available to signed-in users. */
@Controller('blog')
export class PublishedPostsController {
  constructor(private blog: BlogService) {}
  @Get('settings') settings() { return this.blog.getSettings(); }
  @Get() list() { return this.blog.listPublished(); }
  @Get(':slug') one(@Param('slug') slug: string) { return this.blog.getPublished(slug); }
}

/** Manage posts (logged in). */
@Controller('posts')
export class PostsController {
  constructor(private blog: BlogService) {}
  @Patch('settings') @Roles(Role.Admin)
  updateSettings(@Body() dto: UpdateBlogSettingsDto) { return this.blog.updateSettings(dto); }
  @Get() list() { return this.blog.listAll(); }
  @Post() @Roles(Role.Admin, Role.Operator)
  create(@Body() dto: CreatePostDto, @Req() req: any) { return this.blog.createPost(dto, req.user.name, req.user.id); }
  @Patch(':id') @Roles(Role.Admin, Role.Operator)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePostDto) { return this.blog.update(id, dto); }
  @Delete(':id') @Roles(Role.Admin)
  remove(@Param('id', ParseIntPipe) id: number) { return this.blog.remove(id); }
}
