import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateBlogIdeaDto, UpdateBlogIdeaDto } from './blog-idea.dto';
import { BlogIdea } from './blog-idea.entity';

@Injectable()
export class BlogIdeasService {
  constructor(
    @InjectRepository(BlogIdea)
    private readonly ideas: Repository<BlogIdea>,
  ) {}

  findAll(): Promise<BlogIdea[]> {
    return this.ideas.find({ order: { createdAt: 'DESC', id: 'DESC' } });
  }

  create(dto: CreateBlogIdeaDto): Promise<BlogIdea> {
    return this.ideas.save(this.ideas.create({
      title: dto.title.trim(),
      notes: dto.notes?.trim() || null,
    }));
  }

  async update(id: number, dto: UpdateBlogIdeaDto): Promise<BlogIdea> {
    const idea = await this.ideas.findOneBy({ id });
    if (!idea) throw new NotFoundException('Blog idea not found.');

    if (dto.title !== undefined) idea.title = dto.title.trim();
    if (dto.notes !== undefined) idea.notes = dto.notes?.trim() || null;
    return this.ideas.save(idea);
  }

  async remove(id: number): Promise<{ deleted: true }> {
    const result = await this.ideas.delete(id);
    if (!result.affected) throw new NotFoundException('Blog idea not found.');
    return { deleted: true };
  }
}
