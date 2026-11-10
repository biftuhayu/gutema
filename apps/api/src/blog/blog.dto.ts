import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsNotEmpty, IsOptional, IsString, IsUrl, MaxLength, MinLength, ValidateNested } from 'class-validator';

export class CreatePostDto {
  @IsString() @MinLength(3) title: string;
  @IsOptional() @IsString() excerpt?: string;
  @IsString() @MinLength(1) content: string;
  @IsOptional() @IsBoolean() published?: boolean;
}
export class UpdatePostDto extends PartialType(CreatePostDto) {}

export class UpdateBlogSettingsDto {
  @IsString() @MinLength(1) @MaxLength(120) title: string;
  @IsString() @MaxLength(500) description: string;
}

export class CustomSocialLinkDto {
  @IsString() @IsNotEmpty() @MaxLength(40)
  name: string;

  @IsString() @IsNotEmpty() @MaxLength(255) @IsUrl({ require_protocol: true, protocols: ['https'] })
  url: string;
}

export class UpdateSocialMediaSettingsDto {
  @IsOptional() @IsString() @MaxLength(255) @IsUrl({ require_protocol: true, protocols: ['https'] })
  telegramUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(255) @IsUrl({ require_protocol: true, protocols: ['https'] })
  whatsappUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(255) @IsUrl({ require_protocol: true, protocols: ['https'] })
  linkedinUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(255) @IsUrl({ require_protocol: true, protocols: ['https'] })
  facebookUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(255) @IsUrl({ require_protocol: true, protocols: ['https'] })
  instagramUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(255) @IsUrl({ require_protocol: true, protocols: ['https'] })
  wechatUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(255) @IsUrl({ require_protocol: true, protocols: ['https'] })
  youtubeUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(255) @IsUrl({ require_protocol: true, protocols: ['https'] })
  tiktokUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(255) @IsUrl({ require_protocol: true, protocols: ['https'] })
  xUrl?: string | null;
  @IsOptional() @IsArray() @ArrayMaxSize(10) @ValidateNested({ each: true }) @Type(() => CustomSocialLinkDto)
  customSocialLinks?: CustomSocialLinkDto[] | null;
}
