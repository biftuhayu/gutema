import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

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
