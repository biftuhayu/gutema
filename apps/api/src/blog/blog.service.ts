import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrudService } from '../common/crud.service';
import { CreatePostDto } from './blog.dto';
import { Post } from './post.entity';

const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'post';

@Injectable()
export class BlogService extends CrudService<Post> {
  constructor(@InjectRepository(Post) repo: Repository<Post>) {
    super(repo);
  }

  listPublished() {
    return this.repo.find({
      where: { published: true },
      order: { createdAt: 'DESC' },
      select: ['id', 'title', 'slug', 'excerpt', 'authorName', 'createdAt'],
    });
  }

  async getPublished(slug: string) {
    const post = await this.repo.findOne({ where: { slug, published: true } });
    if (!post) throw new NotFoundException('Post not found');
    return post;
  }

  listAll() {
    return this.repo.find({ order: { createdAt: 'DESC' } });
  }

  async createPost(dto: CreatePostDto, authorName: string) {
    const base = slugify(dto.title);
    let slug = base;
    for (let i = 2; await this.repo.exist({ where: { slug } }); i++) slug = `${base}-${i}`;
    return this.create({ ...dto, slug, authorName });
  }
}
