import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrudService } from '../common/crud.service';
import { BlogPostComment } from './blog-post-comment.entity';
import { BlogPostReaction } from './blog-post-reaction.entity';
import { CreatePostDto, UpdateBlogSettingsDto, UpdatePostDto, UpdateSocialMediaSettingsDto } from './blog.dto';
import { BlogSettings } from './blog-settings.entity';
import { BlogSliderPhoto, type SliderAudience } from './blog-slider-photo.entity';
import { Post } from './post.entity';
import { Role } from '../common/roles';
import type { SliderPhotoFitMode } from '@app/types';

const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'post';

const POST_REACTION_EMOJIS = ['😂', '👏', '🔥', '😍', '🎉', '🙏', '😊', '💯'];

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
  fitMode: SliderPhotoFitMode;
  isPinned: boolean;
};

@Injectable()
export class BlogService extends CrudService<Post> {
  constructor(
    @InjectRepository(Post) repo: Repository<Post>,
    @InjectRepository(BlogSettings) private settingsRepo: Repository<BlogSettings>,
    @InjectRepository(BlogSliderPhoto) private sliderPhotosRepo: Repository<BlogSliderPhoto>,
    @InjectRepository(BlogPostComment) private postCommentsRepo: Repository<BlogPostComment>,
    @InjectRepository(BlogPostReaction) private postReactionsRepo: Repository<BlogPostReaction>,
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

  async getSliderPhotos(audience: SliderAudience = 'homepage') {
    const settings = await this.getSettings();
    const selectedPostIds = audience === 'homepage' ? await this.getSliderPostIds() : [];
    const selectedPosts = selectedPostIds.length
      ? await this.repo.createQueryBuilder('post')
          .addSelect(['post.sliderPhotoMimeType', 'post.sliderPhotoTitle', 'post.sliderPhotoDescription', 'post.sliderPhotoCropX', 'post.sliderPhotoCropY', 'post.sliderPhotoRotation', 'post.sliderPhotoFitMode'])
          .where('post.id IN (:...selectedPostIds)', { selectedPostIds })
          .andWhere('post.published = :published', { published: true })
          .select([
            'post.id', 'post.title', 'post.excerpt', 'post.createdAt',
            'post.sliderPhotoMimeType', 'post.sliderPhotoTitle', 'post.sliderPhotoDescription',
            'post.sliderPhotoCropX', 'post.sliderPhotoCropY',
            'post.sliderPhotoRotation', 'post.sliderPhotoFitMode',
          ])
          .getMany()
      : [];
    const photos = await this.sliderPhotosRepo.find({
      where: { audience },
      order: { id: 'ASC' },
      select: ['id', 'title', 'description', 'cropX', 'cropY', 'rotation', 'fitMode', 'isPinned', 'createdAt'],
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
      fitMode: photo.fitMode,
      isPinned: photo.isPinned,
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
        fitMode: post.sliderPhotoFitMode ?? 'fit',
        isPinned: false,
      }];
    });
    const slides = [...independentSlides, ...legacySlides];
    let orderedIds: string[] = [];
    if (settings.sliderOrder) {
      let savedOrder: unknown;
      try {
        savedOrder = JSON.parse(settings.sliderOrder);
      } catch {
        throw new Error('Saved slider photo order is invalid.');
      }
      if (
        !savedOrder ||
        typeof savedOrder !== 'object' ||
        !('homepage' in savedOrder) ||
        !('dashboard' in savedOrder) ||
        !this.isStringArray(savedOrder.homepage) ||
        !this.isStringArray(savedOrder.dashboard)
      ) {
        throw new Error('Saved slider photo order is invalid.');
      }
      orderedIds = audience === 'homepage' ? savedOrder.homepage : savedOrder.dashboard;
    }
    const orderIndex = new Map(orderedIds.map((id, index) => [id, index]));
    return slides.sort((first, second) => {
      const pinnedDifference = Number(second.isPinned) - Number(first.isPinned);
      if (pinnedDifference !== 0) return pinnedDifference;
      const firstOrder = orderIndex.get(first.id);
      const secondOrder = orderIndex.get(second.id);
      if (firstOrder !== undefined && secondOrder !== undefined) {
        return firstOrder - secondOrder;
      }
      if (firstOrder === undefined && secondOrder !== undefined) return -1;
      if (firstOrder !== undefined && secondOrder === undefined) return 1;
      const createdAtDifference = second.createdAt.getTime() - first.createdAt.getTime();
      if (createdAtDifference !== 0) return createdAtDifference;
      return (second.photoId ?? second.legacyPostId ?? 0) -
        (first.photoId ?? first.legacyPostId ?? 0);
    });
  }

  async updateSliderPhotoOrder(audience: SliderAudience, orderedIds: string[]) {
    const currentSlides = await this.getSliderPhotos(audience);
    const currentIds = new Set(currentSlides.map(({ id }) => id));
    if (
      orderedIds.length !== currentIds.size ||
      new Set(orderedIds).size !== orderedIds.length ||
      orderedIds.some((id) => !currentIds.has(id))
    ) {
      throw new BadRequestException('The slider order must include each current slide exactly once.');
    }

    const settings = await this.getSettings();
    let savedOrder: { homepage: string[]; dashboard: string[] } = {
      homepage: [],
      dashboard: [],
    };
    if (settings.sliderOrder) {
      savedOrder = JSON.parse(settings.sliderOrder);
    }
    savedOrder[audience] = orderedIds;
    await this.settingsRepo.update(1, { sliderOrder: JSON.stringify(savedOrder) });
  }

  private isStringArray(value: unknown): value is string[] {
    return Array.isArray(value) && value.every((id) => typeof id === 'string');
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

  async addIndependentSliderPhotos(photos: { image: Buffer; mimeType: string; title: string; description: string; cropX: number; cropY: number; rotation: number; fitMode: SliderPhotoFitMode; audience: SliderAudience }[]) {
    await this.sliderPhotosRepo.insert(photos.map((photo) => ({
      image: photo.image,
      mimeType: photo.mimeType,
      title: photo.title.trim(),
      description: photo.description.trim(),
      audience: photo.audience,
      cropX: photo.cropX,
      cropY: photo.cropY,
      rotation: photo.rotation,
      fitMode: photo.fitMode,
    })));
  }

  async updateSliderPhotoDetails(photoId: number, title: string, description: string, cropX?: number, cropY?: number, rotation?: number, fitMode?: SliderPhotoFitMode, isPinned?: boolean) {
    const photo = await this.sliderPhotosRepo.findOneBy({ id: photoId });
    if (!photo) throw new NotFoundException('Slider photo not found');
    await this.sliderPhotosRepo.manager.transaction(async (manager) => {
      const photos = manager.getRepository(BlogSliderPhoto);
      if (isPinned) {
        await photos.update({ audience: photo.audience }, { isPinned: false });
      }
      await photos.update(photoId, {
        title: title.trim(),
        description: description.trim(),
        ...(cropX === undefined ? {} : { cropX }),
        ...(cropY === undefined ? {} : { cropY }),
        ...(rotation === undefined ? {} : { rotation }),
        ...(fitMode === undefined ? {} : { fitMode }),
        ...(isPinned === undefined ? {} : { isPinned }),
      });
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
      sliderPhotoFitMode: 'fit',
    });
  }

  async updateLegacySliderPhotoDetails(postId: number, title: string, description: string, cropX?: number, cropY?: number, rotation?: number, fitMode?: SliderPhotoFitMode) {
    const post = await this.repo.findOneBy({ id: postId });
    if (!post?.sliderPhotoMimeType) throw new NotFoundException('Slider photo not found');
    await this.repo.update(postId, {
      sliderPhotoTitle: title.trim(),
      sliderPhotoDescription: description.trim(),
      ...(cropX === undefined ? {} : { sliderPhotoCropX: cropX }),
      ...(cropY === undefined ? {} : { sliderPhotoCropY: cropY }),
      ...(rotation === undefined ? {} : { sliderPhotoRotation: rotation }),
      ...(fitMode === undefined ? {} : { sliderPhotoFitMode: fitMode }),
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
      order: { createdAt: 'DESC', id: 'DESC' },
      select: ['id', 'title', 'slug', 'excerpt', 'authorName', 'createdAt'],
    });
  }

  async getPublished(slug: string) {
    const post = await this.repo.findOne({ where: { slug, published: true } });
    if (!post) throw new NotFoundException('Post not found');
    return post;
  }

  async getPostEngagement(postId: number, userId: number) {
    await this.requirePublishedPost(postId);
    const [reactionRows, myReaction, comments] = await Promise.all([
      this.postReactionsRepo.createQueryBuilder('reaction')
        .select('reaction.reaction', 'reaction')
        .addSelect('reaction.emoji', 'emoji')
        .addSelect('COUNT(*)', 'count')
        .where('reaction.postId = :postId', { postId })
        .groupBy('reaction.reaction')
        .addGroupBy('reaction.emoji')
        .getRawMany<{ reaction: string; emoji: string | null; count: string }>(),
      this.postReactionsRepo.findOneBy({ postId, userId }),
      this.postCommentsRepo.createQueryBuilder('comment')
        .addSelect('comment.photoMimeType')
        .where('comment.postId = :postId', { postId })
        .orderBy('comment.createdAt', 'ASC')
        .getMany(),
    ]);

    const reactionCounts = {
      like: 0,
      love: 0,
      dislike: 0,
      emojis: {} as Record<string, number>,
    };
    for (const row of reactionRows) {
      const count = Number(row.count);
      if (row.reaction === 'emoji' && row.emoji) reactionCounts.emojis[row.emoji] = count;
      else if (row.reaction === 'like' || row.reaction === 'love' || row.reaction === 'dislike') {
        reactionCounts[row.reaction] = count;
      }
    }

    return {
      reactionCounts,
      myReaction: myReaction ? { reaction: myReaction.reaction, emoji: myReaction.emoji } : null,
      comments: comments.map((comment) => ({
        id: comment.id,
        userId: comment.userId,
        authorName: comment.authorName,
        content: comment.content,
        hasPhoto: Boolean(comment.photoMimeType),
        createdAt: comment.createdAt,
        updatedAt: comment.updatedAt,
      })),
    };
  }

  async setPostReaction(postId: number, userId: number, reaction: string, emoji?: string) {
    await this.requirePublishedPost(postId);
    if (!['like', 'love', 'dislike', 'emoji'].includes(reaction)) {
      throw new BadRequestException('Choose a supported reaction.');
    }
    if (reaction === 'emoji' && (!emoji || !POST_REACTION_EMOJIS.includes(emoji))) {
      throw new BadRequestException('Choose an emoji from the available reactions.');
    }

    const normalizedEmoji = reaction === 'emoji' ? emoji! : null;
    const current = await this.postReactionsRepo.findOneBy({ postId, userId });
    if (current?.reaction === reaction && current.emoji === normalizedEmoji) {
      await this.postReactionsRepo.delete({ postId, userId });
    } else {
      await this.postReactionsRepo.upsert(
        { postId, userId, reaction: reaction as BlogPostReaction['reaction'], emoji: normalizedEmoji },
        ['postId', 'userId'],
      );
    }
    return this.getPostEngagement(postId, userId);
  }

  async addPostComment(
    postId: number,
    userId: number,
    authorName: string,
    content: string,
    photo: Buffer | null,
    photoMimeType: string | null,
  ) {
    await this.requirePublishedPost(postId);
    const normalizedContent = content.trim();
    if (!normalizedContent && !photo) {
      throw new BadRequestException('Write a message or attach a photo.');
    }
    if (normalizedContent.length > 2000) {
      throw new BadRequestException('Messages must be 2000 characters or fewer.');
    }

    const comment = await this.postCommentsRepo.save(this.postCommentsRepo.create({
      postId,
      userId,
      authorName: authorName.trim().slice(0, 120),
      content: normalizedContent,
      photo,
      photoMimeType,
    }));
    return {
      id: comment.id,
      authorName: comment.authorName,
      content: comment.content,
      hasPhoto: Boolean(photo),
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
    };
  }

  async updatePostComment(postId: number, commentId: number, userId: number, content: string) {
    await this.requirePublishedPost(postId);
    const comment = await this.postCommentsRepo.createQueryBuilder('comment')
      .addSelect('comment.photoMimeType')
      .where('comment.id = :commentId', { commentId })
      .andWhere('comment.postId = :postId', { postId })
      .getOne();
    if (!comment) throw new NotFoundException('Comment not found');
    if (comment.userId !== userId) {
      throw new ForbiddenException('You can only edit your own comments.');
    }

    const normalizedContent = content.trim();
    if (!normalizedContent && !comment.photoMimeType) {
      throw new BadRequestException('Write a message or attach a photo.');
    }
    if (normalizedContent.length > 2000) {
      throw new BadRequestException('Messages must be 2000 characters or fewer.');
    }

    const update = await this.postCommentsRepo.update(
      { id: commentId, postId },
      { content: normalizedContent, updatedAt: new Date() },
    );
    if (!update.affected) throw new NotFoundException('Comment not found');
    return { updated: true };
  }

  async getPostCommentPhoto(postId: number, commentId: number) {
    const comment = await this.postCommentsRepo.createQueryBuilder('comment')
      .addSelect(['comment.photo', 'comment.photoMimeType'])
      .where('comment.id = :commentId', { commentId })
      .andWhere('comment.postId = :postId', { postId })
      .getOne();
    if (!comment?.photo || !comment.photoMimeType) throw new NotFoundException('Photo reply not found');
    return { data: comment.photo, mimeType: comment.photoMimeType };
  }

  async deletePostComment(postId: number, commentId: number, userId: number, role: Role) {
    const comment = await this.postCommentsRepo.findOneBy({ id: commentId, postId });
    if (!comment) throw new NotFoundException('Comment not found');
    if (role !== Role.Admin && comment.userId !== userId) {
      throw new ForbiddenException('You can only delete your own comments.');
    }
    await this.postCommentsRepo.delete(commentId);
    return { deleted: true };
  }

  private async requirePublishedPost(postId: number) {
    const post = await this.repo.findOneBy({ id: postId, published: true });
    if (!post) throw new NotFoundException('Post not found');
  }

  async removePost(id: number, userId: number, role: Role) {
    return this.repo.manager.transaction(async (manager) => {
      const post = await manager.findOneBy(Post, { id });
      if (!post) throw new NotFoundException('Not found');
      if (role !== Role.Admin && post.createdById !== userId) {
        throw new ForbiddenException('You can only delete your own posts.');
      }
      await manager.delete(BlogPostReaction, { postId: id });
      await manager.delete(BlogPostComment, { postId: id });
      await manager.remove(post);
      return { deleted: true };
    });
  }

  async updatePost(id: number, dto: UpdatePostDto, userId: number) {
    const post = await this.repo.findOneBy({ id });
    if (!post) throw new NotFoundException('Not found');
    if (post.createdById !== userId) {
      throw new ForbiddenException('You can only edit your own posts.');
    }
    return this.repo.save(this.repo.merge(post, dto));
  }

  listAll(createdById?: number) {
    const query = this.repo.createQueryBuilder('post')
      .addSelect(['post.sliderPhotoMimeType', 'post.sliderPhotoTitle', 'post.sliderPhotoDescription', 'post.sliderPhotoCropX', 'post.sliderPhotoCropY', 'post.sliderPhotoRotation', 'post.sliderPhotoFitMode'])
      .orderBy('post.createdAt', 'DESC')
      .addOrderBy('post.id', 'DESC');
    if (createdById !== undefined) {
      query.andWhere('post.createdById = :createdById', { createdById });
    }
    return query.getMany();
  }

  async createPost(dto: CreatePostDto, authorName: string, createdById: number) {
    const base = slugify(dto.title);
    let slug = base;
    for (let i = 2; await this.repo.exist({ where: { slug } }); i++) slug = `${base}-${i}`;
    return this.create({ ...dto, slug, authorName, createdById });
  }
}
