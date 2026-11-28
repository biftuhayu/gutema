import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { Roles } from '../common/decorators';
import { Role } from '../common/roles';
import { CreateBlogIdeaDto, UpdateBlogIdeaDto } from './blog-idea.dto';
import { BlogIdeasService } from './blog-ideas.service';

@Controller('blog-ideas')
export class BlogIdeasController {
  constructor(private readonly ideas: BlogIdeasService) {}

  @Get()
  findAll() {
    return this.ideas.findAll();
  }

  @Post()
  @Roles(Role.Admin, Role.Operator)
  create(@Body() dto: CreateBlogIdeaDto) {
    return this.ideas.create(dto);
  }

  @Patch(':id')
  @Roles(Role.Admin, Role.Operator)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateBlogIdeaDto) {
    return this.ideas.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.Admin, Role.Operator)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.ideas.remove(id);
  }
}
