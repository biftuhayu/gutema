import { PartialType } from '@nestjs/mapped-types';
import { IsArray, IsDateString, IsEnum, IsInt, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { TourStatus } from './tour.entity';

export class CreateTourDto {
  @IsString() @MinLength(2) name: string;
  @IsString() @MinLength(2) departure: string;
  @IsString() @MinLength(2) destination: string;
  @IsDateString() startDate: string;
  @IsDateString() endDate: string;
  @IsOptional() @IsNumber() @Min(0) price?: number;
  @IsOptional() @IsInt() @Min(0) capacity?: number;
  @IsOptional() @IsEnum(TourStatus) status?: TourStatus;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsArray() @IsInt({ each: true }) resourceIds?: number[];
}
export class UpdateTourDto extends PartialType(CreateTourDto) {
  @IsOptional() @IsNumber() profitOverride?: number | null;
}
