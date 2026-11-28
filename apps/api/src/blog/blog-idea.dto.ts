import { PartialType } from '@nestjs/mapped-types';
import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CreateBlogIdeaDto {
  @IsString() @MinLength(1) @MaxLength(255) @Matches(/\S/) title: string;
  @IsOptional() @IsString() @MaxLength(2000) notes?: string | null;
}

export class UpdateBlogIdeaDto extends PartialType(CreateBlogIdeaDto) {}
