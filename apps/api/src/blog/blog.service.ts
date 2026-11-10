import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrudService } from '../common/crud.service';
import { CreatePostDto, UpdateBlogSettingsDto, UpdateSocialMediaSettingsDto } from './blog.dto';
import { BlogSettings } from './blog-settings.entity';
import { BlogSliderPhoto } from './blog-slider-photo.entity';
import { Post } from './post.entity';

const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'post';

type SliderPhotoItem = {
  id: string;
  photoId: number | null;
  legacyPostId: number | null;
  createdAt: Date;
  photoUrl: string;
  photoTitle: string;
  photoDescription: string;
  cropX: number;
  cropY: number;
  rotation: number;
};

@Injectable()
export class BlogService extends CrudService<Post> {
  constructor(
    @InjectRepository(Post) repo: Repository<Post>,
    @InjectRepository(BlogSettings) private settingsRepo: Repository<BlogSettings>,
    @InjectRepository(BlogSliderPhoto) private sliderPhotosRepo: Repository<BlogSliderPhoto>,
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

  async updateSocialMediaSettings(data: UpdateSocialMediaSettingsDto) {
    const settings = await this.getSettings();
    return this.settingsRepo.save({ ...settings, ...data });
  }

  async getSiteLogo() {
    const settings = await this.settingsRepo.createQueryBuilder('settings')
      .addSelect(['settings.siteLogo', 'settings.siteLogoMimeType'])
      .where('settings.id = :id', { id: 1 })
      .getOne();
    if (!settings?.siteLogo || !settings.siteLogoMimeType) return null;
    return { data: settings.siteLogo, mimeType: settings.siteLogoMimeType };
  }

  async getSiteIcon(kind: 'favicon' | 'apple') {
    const column = kind === 'favicon' ? 'settings.siteFavicon' : 'settings.siteAppleIcon';
    const settings = await this.settingsRepo.createQueryBuilder('settings')
      .addSelect(column)
      .where('settings.id = :id', { id: 1 })
      .getOne();
    const data = kind === 'favicon' ? settings?.siteFavicon : settings?.siteAppleIcon;
    if (!data) return null;
    return { data, mimeType: kind === 'favicon' ? 'image/x-icon' : 'image/png' };
  }

  async getSiteIconVersion() {
    const settings = await this.settingsRepo.createQueryBuilder('settings')
      .addSelect('settings.siteFavicon')
      .where('settings.id = :id', { id: 1 })
      .getOne();
    return settings?.siteFavicon
      ? createHash('sha256').update(settings.siteFavicon).digest('hex')
      : 'default';
  }

  async updateSiteLogo(data: Buffer, mimeType: string, favicon: Buffer, appleIcon: Buffer | null) {
    const settings = await this.getSettings();
    await this.settingsRepo.save({
      ...settings,
      siteLogo: data,
      siteLogoMimeType: mimeType,
      siteFavicon: favicon,
      siteAppleIcon: appleIcon,
    });
  }

  async getSliderPostIds() {
    const settings = await this.getSettings();
    const postIds: unknown = settings.sliderPostIds ? JSON.parse(settings.sliderPostIds) : [];
    const isPostId = (id: unknown): id is number => typeof id === 'number' && Number.isInteger(id) && id > 0;
    if (!Array.isArray(postIds) || !postIds.every(isPostId)) {
      throw new Error('Saved blog slider post IDs are invalid.');
    }
    return postIds;
  }

  async getSliderPhotos() {
    const selectedPostIds = await this.getSliderPostIds();
    const selectedPosts = selectedPostIds.length
      ? await this.repo.createQueryBuilder('post')
          .addSelect(['post.sliderPhotoMimeType', 'post.sliderPhotoTitle', 'post.sliderPhotoDescription', 'post.sliderPhotoCropX', 'post.sliderPhotoCropY', 'post.sliderPhotoRotation'])
          .where('post.id IN (:...selectedPostIds)', { selectedPostIds })
          .andWhere('post.published = :published', { published: true })
          .select([
            'post.id', 'post.title', 'post.excerpt', 'post.createdAt',
            'post.sliderPhotoMimeType', 'post.sliderPhotoTitle', 'post.sliderPhotoDescription',
            'post.sliderPhotoCropX', 'post.sliderPhotoCropY',
            'post.sliderPhotoRotation',
          ])
          .getMany()
      : [];
    const photos = await this.sliderPhotosRepo.find({
      order: { id: 'ASC' },
      select: ['id', 'title', 'description', 'cropX', 'cropY', 'rotation', 'createdAt'],
    });
    const independentSlides: SliderPhotoItem[] = photos.map((photo) => ({
      id: `photo-${photo.id}`,
      photoId: photo.id,
      legacyPostId: null,
      createdAt: photo.createdAt,
      photoUrl: `/blog/slider/photos/${photo.id}`,
      photoTitle: photo.title,
      photoDescription: photo.description,
      cropX: photo.cropX,
      cropY: photo.cropY,
      rotation: photo.rotation,
    }));
    const legacySlides: SliderPhotoItem[] = selectedPosts.flatMap((post) => {
      if (!post.sliderPhotoMimeType) return [];
      return [{
        id: `legacy-${post.id}`,
        photoId: null,
        legacyPostId: post.id,
        createdAt: post.createdAt,
        photoUrl: `/blog/slider/${post.id}/photo`,
        photoTitle: post.sliderPhotoTitle || post.title,
        photoDescription: post.sliderPhotoDescription || post.excerpt,
        cropX: post.sliderPhotoCropX ?? 50,
        cropY: post.sliderPhotoCropY ?? 50,
        rotation: post.sliderPhotoRotation ?? 0,
      }];
    });
    return [...independentSlides, ...legacySlides].sort(
      (first, second) => first.createdAt.getTime() - second.createdAt.getTime(),
    );
  }

  async getSliderPhoto(id: number) {
    const post = await this.repo.createQueryBuilder('post')
      .addSelect(['post.sliderPhoto', 'post.sliderPhotoMimeType'])
      .where('post.id = :id', { id })
      .andWhere('post.published = :published', { published: true })
      .getOne();
    if (!post?.sliderPhoto || !post.sliderPhotoMimeType) return null;
    return { data: post.sliderPhoto, mimeType: post.sliderPhotoMimeType };
  }

  async addIndependentSliderPhotos(photos: { image: Buffer; mimeType: string; title: string; description: string; cropX: number; cropY: number; rotation: number }[]) {
    await this.sliderPhotosRepo.insert(photos.map((photo) => ({
      image: photo.image,
      mimeType: photo.mimeType,
      title: photo.title.trim(),
      description: photo.description.trim(),
      cropX: photo.cropX,
      cropY: photo.cropY,
      rotation: photo.rotation,
    })));
  }

  async updateSliderPhotoDetails(photoId: number, title: string, description: string, cropX?: number, cropY?: number, rotation?: number) {
    const photo = await this.sliderPhotosRepo.findOneBy({ id: photoId });
    if (!photo) throw new NotFoundException('Slider photo not found');
    await this.sliderPhotosRepo.update(photoId, {
      title: title.trim(),
      description: description.trim(),
      ...(cropX === undefined ? {} : { cropX }),
      ...(cropY === undefined ? {} : { cropY }),
      ...(rotation === undefined ? {} : { rotation }),
    });
  }

  async deleteSliderPhoto(photoId: number) {
    const photo = await this.sliderPhotosRepo.findOneBy({ id: photoId });
    if (!photo) throw new NotFoundException('Slider photo not found');
    await this.sliderPhotosRepo.delete(photoId);
  }

  async deleteLegacySliderPhoto(postId: number) {
    const post = await this.repo.findOneBy({ id: postId });
    if (!post?.sliderPhotoMimeType) throw new NotFoundException('Slider photo not found');
    await this.repo.update(postId, {
      sliderPhoto: null,
      sliderPhotoMimeType: null,
      sliderPhotoTitle: null,
      sliderPhotoDescription: null,
      sliderPhotoCropX: 50,
      sliderPhotoCropY: 50,
      sliderPhotoRotation: 0,
    });
  }

  async updateLegacySliderPhotoDetails(postId: number, title: string, description: string, cropX?: number, cropY?: number, rotation?: number) {
    const post = await this.repo.findOneBy({ id: postId });
    if (!post?.sliderPhotoMimeType) throw new NotFoundException('Slider photo not found');
    await this.repo.update(postId, {
      sliderPhotoTitle: title.trim(),
      sliderPhotoDescription: description.trim(),
      ...(cropX === undefined ? {} : { sliderPhotoCropX: cropX }),
      ...(cropY === undefined ? {} : { sliderPhotoCropY: cropY }),
      ...(rotation === undefined ? {} : { sliderPhotoRotation: rotation }),
    });
  }

  async getSliderGalleryPhoto(photoId: number) {
    const photo = await this.sliderPhotosRepo.createQueryBuilder('photo')
      .addSelect('photo.image')
      .where('photo.id = :photoId', { photoId })
      .getOne();
    if (!photo) return null;
    return { data: photo.image, mimeType: photo.mimeType };
  }

  async listSliderPhotos() {
    return this.getSliderPhotos();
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
    return this.repo.createQueryBuilder('post')
      .addSelect(['post.sliderPhotoMimeType', 'post.sliderPhotoTitle', 'post.sliderPhotoDescription', 'post.sliderPhotoCropX', 'post.sliderPhotoCropY', 'post.sliderPhotoRotation'])
      .orderBy('post.createdAt', 'DESC')
      .getMany();
  }

  async createPost(dto: CreatePostDto, authorName: string, createdById: number) {
    const base = slugify(dto.title);
    let slug = base;
    for (let i = 2; await this.repo.exist({ where: { slug } }); i++) slug = `${base}-${i}`;
    return this.create({ ...dto, slug, authorName, createdById });
  }
}
