import { PartialType } from '@nestjs/mapped-types';
import { IsDateString, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class CreateBookDto {
  @IsString() @MinLength(1) @MaxLength(255) title: string;
  @IsString() @MinLength(1) @MaxLength(255) author: string;
  @IsOptional() @IsString() @MaxLength(30) isbn?: string | null;
  @IsOptional() @IsString() @MaxLength(255) publisher?: string | null;
  @IsOptional() @IsString() @MaxLength(100) category?: string | null;
  @IsOptional() @IsInt() @Min(0) @Max(9999) publishedYear?: number | null;
  @IsOptional() @IsDateString() boughtDate?: string | null;
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(9999999999.99) price?: number | null;
  @IsInt() @Min(0) @Max(100000) quantity: number;
  @IsOptional() @IsString() @MaxLength(2000) notes?: string | null;
}

export class UpdateBookDto extends PartialType(CreateBookDto) {}
