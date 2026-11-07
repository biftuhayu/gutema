import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrudService } from '../common/crud.service';
import { CreatePostDto, UpdateBlogSettingsDto } from './blog.dto';
import { BlogSettings } from './blog-settings.entity';
import { Post } from './post.entity';

const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'post';

@Injectable()
export class BlogService extends CrudService<Post> {
  constructor(
    @InjectRepository(Post) repo: Repository<Post>,
    @InjectRepository(BlogSettings) private settingsRepo: Repository<BlogSettings>,
  ) {
    super(repo);
  }

  async getSettings() {
    await this.settingsRepo
      .createQueryBuilder()
      .insert()
      .values({ id: 1, title: 'News and travel notes', description: 'Updates from our tour team.' })
      .orIgnore()
      .execute();
    return this.settingsRepo.findOneByOrFail({ id: 1 });
  }

  async updateSettings(data: UpdateBlogSettingsDto) {
    const settings = await this.getSettings();
    return this.settingsRepo.save({ ...settings, ...data });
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

  async createPost(dto: CreatePostDto, authorName: string, createdById: number) {
    const base = slugify(dto.title);
    let slug = base;
    for (let i = 2; await this.repo.exist({ where: { slug } }); i++) slug = `${base}-${i}`;
    return this.create({ ...dto, slug, authorName, createdById });
  }
}
