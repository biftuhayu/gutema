import { BadRequestException, Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, Req, Res, UploadedFile, UploadedFiles, UseInterceptors } from '@nestjs/common';
import { FileFieldsInterceptor, FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { Public, Roles } from '../common/decorators';
import { Role } from '../common/roles';
import { CreatePostDto, UpdateBlogSettingsDto, UpdatePostDto, UpdateSocialMediaSettingsDto } from './blog.dto';
import { BlogService } from './blog.service';
import type { SliderPhotoFitMode } from '@app/types';

function getSliderPhotoMimeType(buffer: Buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  throw new BadRequestException('Upload a JPEG, PNG, or WebP image.');
}

function getSiteLogoMimeType(buffer: Buffer) {
  if (isIco(buffer)) return 'image/x-icon';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  throw new BadRequestException('Upload a PNG, JPEG, WebP, or ICO logo image.');
}

function isIco(buffer: Buffer) {
  if (buffer.length < 22 || buffer.readUInt16LE(0) !== 0 || buffer.readUInt16LE(2) !== 1) return false;
  const imageCount = buffer.readUInt16LE(4);
  if (imageCount < 1 || buffer.length < 6 + imageCount * 16) return false;
  for (let index = 0; index < imageCount; index++) {
    const entry = 6 + index * 16;
    const size = buffer.readUInt32LE(entry + 8);
    const offset = buffer.readUInt32LE(entry + 12);
    if (size === 0 || offset < 6 + imageCount * 16 || offset + size > buffer.length) return false;
  }
  return true;
}

function getCropPosition(value: unknown, field: string, defaultValue?: number) {
  if (value === undefined && defaultValue !== undefined) return defaultValue;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 100) {
    throw new BadRequestException(`${field} must be a whole number from 0 to 100.`);
  }
  return value;
}

function getPhotoRotation(value: unknown, defaultValue?: number): number {
  if (value === undefined && defaultValue !== undefined) return defaultValue;
  if (value !== 0 && value !== 90 && value !== 180 && value !== 270) {
    throw new BadRequestException('Photo rotation must be 0, 90, 180, or 270 degrees.');
  }
  return value;
}

function getPhotoFitMode(value: unknown, defaultValue?: SliderPhotoFitMode): SliderPhotoFitMode {
  if (value === undefined && defaultValue !== undefined) return defaultValue;
  if (value !== 'fit' && value !== 'fill') {
    throw new BadRequestException('Photo fit mode must be fit or fill.');
  }
  return value;
}

/** Published blog content and featured images are publicly readable. */
@Controller('blog')
export class PublishedPostsController {
  constructor(private blog: BlogService) {}
  @Public() @Get('settings') settings() { return this.blog.getSettings(); }
  @Public() @Get('slider')
  slider(@Query('audience') audience?: string) {
    const selectedAudience = audience ?? 'homepage';
    if (selectedAudience !== 'homepage' && selectedAudience !== 'dashboard') {
      throw new BadRequestException('Slider audience must be homepage or dashboard.');
    }
    return this.blog.getSliderPhotos(selectedAudience);
  }
  @Public() @Get('logo/version')
  async logoVersion() {
    return { version: await this.blog.getSiteIconVersion() };
  }
  @Public() @Get('logo')
  async logo(@Res() res: Response) {
    const logo = await this.blog.getSiteLogo();
    if (!logo) return res.status(404).send();
    return res.set({ 'Content-Type': logo.mimeType, 'Cache-Control': 'no-store' }).send(logo.data);
  }
  @Public() @Get('favicon.ico')
  async favicon(@Res() res: Response) {
    const icon = await this.blog.getSiteIcon('favicon');
    if (!icon) return res.status(404).send();
    return res.set({ 'Content-Type': icon.mimeType, 'Cache-Control': 'no-cache, must-revalidate' }).send(icon.data);
  }
  @Public() @Get('favicon.png')
  async faviconPng(@Res() res: Response) {
    const icon = await this.blog.getSiteIcon('apple');
    if (!icon) return res.status(404).send();
    return res.set({ 'Content-Type': icon.mimeType, 'Cache-Control': 'no-cache, must-revalidate' }).send(icon.data);
  }
  @Public() @Get('apple-touch-icon.png')
  async appleTouchIcon(@Res() res: Response) {
    const icon = await this.blog.getSiteIcon('apple');
    if (!icon) return res.status(404).send();
    return res.set({ 'Content-Type': icon.mimeType, 'Cache-Control': 'no-cache, must-revalidate' }).send(icon.data);
  }
  @Public() @Get('slider/photos/:id/photo')
  async sliderGalleryPhoto(@Param('id', ParseIntPipe) id: number, @Res() res: Response) {
    const photo = await this.blog.getSliderGalleryPhoto(id);
    if (!photo) return res.status(404).send();
    return res.set({ 'Content-Type': photo.mimeType, 'Cache-Control': 'public, max-age=300' }).send(photo.data);
  }
  @Public() @Get('slider/:id/photo')
  async sliderPhoto(@Param('id', ParseIntPipe) id: number, @Res() res: Response) {
    const photo = await this.blog.getSliderPhoto(id);
    if (!photo) return res.status(404).send();
    return res.set({ 'Content-Type': photo.mimeType, 'Cache-Control': 'public, max-age=300' }).send(photo.data);
  }
  @Public() @Get() list() { return this.blog.listPublished(); }
  @Public() @Get(':slug') one(@Param('slug') slug: string) { return this.blog.getPublished(slug); }
}

/** Manage posts (logged in). */
@Controller('posts')
export class PostsController {
  constructor(private blog: BlogService) {}
  @Post('logo') @Roles(Role.Admin)
  @UseInterceptors(FileFieldsInterceptor([
    { name: 'logo', maxCount: 1 },
    { name: 'favicon', maxCount: 1 },
    { name: 'appleIcon', maxCount: 1 },
  ], { limits: { fileSize: 5 * 1024 * 1024, files: 3 } }))
  async uploadSiteLogo(@UploadedFiles() files?: {
    logo?: { buffer: Buffer }[];
    favicon?: { buffer: Buffer }[];
    appleIcon?: { buffer: Buffer }[];
  }) {
    const favicon = files?.favicon?.[0]?.buffer;
    const appleIcon = files?.appleIcon?.[0]?.buffer;
    const logo = files?.logo?.[0]?.buffer ?? (favicon && isIco(favicon) ? favicon : undefined);
    if (!logo?.length || !favicon || !isIco(favicon)) {
      throw new BadRequestException('Choose a PNG/JPEG/WebP logo or a valid ICO file.');
    }
    const mimeType = getSiteLogoMimeType(logo);
    if (appleIcon && !appleIcon.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
      throw new BadRequestException('The browser icon must be a PNG image.');
    }
    await this.blog.updateSiteLogo(logo, mimeType, favicon, appleIcon ?? null);
    return { ok: true };
  }
  @Patch('settings') @Roles(Role.Admin)
  updateSettings(@Body() dto: UpdateBlogSettingsDto) { return this.blog.updateSettings(dto); }
  @Patch('social-settings') @Roles(Role.Admin)
  updateSocialSettings(@Body() dto: UpdateSocialMediaSettingsDto) { return this.blog.updateSocialMediaSettings(dto); }
  @Patch('slider-order') @Roles(Role.Admin)
  updateSliderPhotoOrder(@Body() body: { audience?: string; ids?: string[] } | null) {
    const audience = body?.audience;
    const ids = body?.ids;
    if (audience !== 'homepage' && audience !== 'dashboard') {
      throw new BadRequestException('Slider audience must be homepage or dashboard.');
    }
    if (
      !Array.isArray(ids) ||
      !ids.every((id) =>
        typeof id === 'string' &&
        (/^photo-[1-9]\d*$/.test(id) || /^legacy-[1-9]\d*$/.test(id)),
      ) ||
      new Set(ids).size !== ids.length
    ) {
      throw new BadRequestException('Provide a unique ordered list of valid slider photo IDs.');
    }
    return this.blog.updateSliderPhotoOrder(audience, ids);
  }
  @Post('slider-photos') @Roles(Role.Admin)
  @UseInterceptors(FilesInterceptor('photos', 10, { limits: { fileSize: 5 * 1024 * 1024, files: 10 } }))
  async uploadIndependentSliderPhotos(
    @Body() body: { captions?: string; audience?: string },
    @UploadedFiles() files?: { buffer: Buffer }[],
  ) {
    if (!files?.length) throw new BadRequestException('Choose at least one photo.');
    if (files.reduce((total, file) => total + file.buffer.length, 0) > 12 * 1024 * 1024) {
      throw new BadRequestException('Photos must total 12 MB or less per upload.');
    }

    let captions: { title: string; description: string; cropX?: number; cropY?: number; rotation?: number; fitMode?: SliderPhotoFitMode }[];
    try {
      captions = JSON.parse(body.captions ?? '');
    } catch {
      throw new BadRequestException('Photo titles and descriptions are required.');
    }
    if (!Array.isArray(captions) || captions.length !== files.length) {
      throw new BadRequestException('Provide a title and description for each photo.');
    }
    const audience = body.audience ?? 'homepage';
    if (audience !== 'homepage' && audience !== 'dashboard') {
      throw new BadRequestException('Slider audience must be homepage or dashboard.');
    }

    await this.blog.addIndependentSliderPhotos(files.map((file, index) => {
      const caption = captions[index];
      if (!caption || typeof caption.title !== 'string' || !caption.title.trim() || caption.title.trim().length > 160) {
        throw new BadRequestException(`Photo ${index + 1} needs a title of 160 characters or fewer.`);
      }
      if (typeof caption.description !== 'string' || caption.description.length > 2000) {
        throw new BadRequestException(`Photo ${index + 1} needs a description of 2000 characters or fewer.`);
      }
      return {
        image: file.buffer,
        mimeType: getSliderPhotoMimeType(file.buffer),
        title: caption.title,
        description: caption.description,
        cropX: getCropPosition(caption.cropX, `Photo ${index + 1} horizontal crop`, 50),
        cropY: getCropPosition(caption.cropY, `Photo ${index + 1} vertical crop`, 50),
        rotation: getPhotoRotation(caption.rotation, 0),
        fitMode: getPhotoFitMode(caption.fitMode, audience === 'dashboard' ? 'fill' : 'fit'),
        audience,
      };
    }));
    return { ok: true };
  }
  @Patch('slider-photos/:id') @Roles(Role.Admin)
  updateSliderPhotoDetails(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { title?: string; description?: string; cropX?: number; cropY?: number; rotation?: number; fitMode?: SliderPhotoFitMode; isPinned?: boolean },
  ) {
    if (typeof body.title !== 'string' || !body.title.trim() || body.title.trim().length > 160) {
      throw new BadRequestException('Photo title is required and must be 160 characters or fewer.');
    }
    if (typeof body.description !== 'string' || body.description.length > 2000) {
      throw new BadRequestException('Photo description must be 2000 characters or fewer.');
    }
    const cropX = body.cropX === undefined ? undefined : getCropPosition(body.cropX, 'Horizontal crop');
    const cropY = body.cropY === undefined ? undefined : getCropPosition(body.cropY, 'Vertical crop');
    const rotation = body.rotation === undefined ? undefined : getPhotoRotation(body.rotation);
    const fitMode = body.fitMode === undefined ? undefined : getPhotoFitMode(body.fitMode);
    if (body.isPinned !== undefined && typeof body.isPinned !== 'boolean') {
      throw new BadRequestException('Pinned state must be true or false.');
    }
    return this.blog.updateSliderPhotoDetails(id, body.title, body.description, cropX, cropY, rotation, fitMode, body.isPinned);
  }
  @Delete('slider-photos/:id') @Roles(Role.Admin)
  deleteSliderPhoto(@Param('id', ParseIntPipe) id: number) { return this.blog.deleteSliderPhoto(id); }
  @Delete('slider/legacy/:id') @Roles(Role.Admin)
  deleteLegacySliderPhoto(@Param('id', ParseIntPipe) id: number) { return this.blog.deleteLegacySliderPhoto(id); }
  @Patch('slider/legacy/:id') @Roles(Role.Admin)
  updateLegacySliderPhoto(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { title?: string; description?: string; cropX?: number; cropY?: number; rotation?: number; fitMode?: SliderPhotoFitMode },
  ) {
    if (typeof body.title !== 'string' || !body.title.trim() || body.title.trim().length > 160) {
      throw new BadRequestException('Photo title is required and must be 160 characters or fewer.');
    }
    if (typeof body.description !== 'string' || body.description.length > 2000) {
      throw new BadRequestException('Photo description must be 2000 characters or fewer.');
    }
    const cropX = body.cropX === undefined ? undefined : getCropPosition(body.cropX, 'Horizontal crop');
    const cropY = body.cropY === undefined ? undefined : getCropPosition(body.cropY, 'Vertical crop');
    const rotation = body.rotation === undefined ? undefined : getPhotoRotation(body.rotation);
    const fitMode = body.fitMode === undefined ? undefined : getPhotoFitMode(body.fitMode);
    return this.blog.updateLegacySliderPhotoDetails(id, body.title, body.description, cropX, cropY, rotation, fitMode);
  }
  @Get(':id/engagement') @Roles(Role.Admin, Role.Operator)
  getPostEngagement(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.blog.getPostEngagement(id, req.user.id);
  }
  @Post(':id/reactions') @Roles(Role.Admin, Role.Operator)
  setPostReaction(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: any,
    @Body() body: { reaction?: unknown; emoji?: unknown },
  ) {
    const reaction = typeof body.reaction === 'string' ? body.reaction : '';
    const emoji = typeof body.emoji === 'string' ? body.emoji : undefined;
    return this.blog.setPostReaction(id, req.user.id, reaction, emoji);
  }
  @Post(':id/comments') @Roles(Role.Admin, Role.Operator)
  @UseInterceptors(FileInterceptor('photo', { limits: { fileSize: 5 * 1024 * 1024 } }))
  addPostComment(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: any,
    @Body() body: { content?: string },
    @UploadedFile() file?: { buffer: Buffer; originalname: string },
  ) {
    const uploadedFile = file?.originalname ? file : undefined;
    const photoMimeType = uploadedFile ? getSliderPhotoMimeType(uploadedFile.buffer) : null;
    return this.blog.addPostComment(
      id,
      req.user.id,
      req.user.name,
      typeof body.content === 'string' ? body.content : '',
      uploadedFile?.buffer ?? null,
      photoMimeType,
    );
  }
  @Get(':id/comments/:commentId/photo') @Roles(Role.Admin, Role.Operator)
  async getPostCommentPhoto(
    @Param('id', ParseIntPipe) id: number,
    @Param('commentId', ParseIntPipe) commentId: number,
    @Res() res: Response,
  ) {
    const photo = await this.blog.getPostCommentPhoto(id, commentId);
    return res.set({
      'Content-Type': photo.mimeType,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    }).send(photo.data);
  }
  @Delete(':id/comments/:commentId') @Roles(Role.Admin, Role.Operator)
  deletePostComment(
    @Param('id', ParseIntPipe) id: number,
    @Param('commentId', ParseIntPipe) commentId: number,
    @Req() req: any,
  ) {
    return this.blog.deletePostComment(id, commentId, req.user.id, req.user.role);
  }
  @Patch(':id/comments/:commentId') @Roles(Role.Admin, Role.Operator)
  updatePostComment(
    @Param('id', ParseIntPipe) id: number,
    @Param('commentId', ParseIntPipe) commentId: number,
    @Body() body: { content?: unknown },
    @Req() req: any,
  ) {
    if (!body || typeof body.content !== 'string') {
      throw new BadRequestException('Comment text is required.');
    }
    return this.blog.updatePostComment(id, commentId, req.user.id, body.content);
  }
  @Get() list(@Req() req: any) {
    return this.blog.listAll(req.user.role === Role.Admin ? undefined : req.user.id);
  }
  @Post() @Roles(Role.Admin, Role.Operator)
  create(@Body() dto: CreatePostDto, @Req() req: any) { return this.blog.createPost(dto, req.user.name, req.user.id); }
  @Patch(':id') @Roles(Role.Admin, Role.Operator)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePostDto, @Req() req: any) {
    return this.blog.updatePost(id, dto, req.user.id);
  }
  @Delete(':id') @Roles(Role.Admin, Role.Operator)
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.blog.removePost(id, req.user.id, req.user.role);
  }
}
