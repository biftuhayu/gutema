import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsOptional, IsString, MinLength } from 'class-validator';

export class CreatePostDto {
  @IsString() @MinLength(3) title: string;
  @IsOptional() @IsString() excerpt?: string;
  @IsString() @MinLength(1) content: string;
  @IsOptional() @IsBoolean() published?: boolean;
}
export class UpdatePostDto extends PartialType(CreatePostDto) {}
