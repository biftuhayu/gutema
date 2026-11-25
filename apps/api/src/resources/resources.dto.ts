import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsDateString, IsEnum, IsInt, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { ResourceStatus, ResourceType } from './resource.entity';

export class CreateResourceDto {
  @IsString() @MinLength(2) name: string;
  @IsOptional() @IsEnum(ResourceType) type?: ResourceType;
  @IsOptional() @IsInt() @Min(0) quantity?: number;
  @IsOptional() @IsString() unit?: string;
  @IsOptional() @IsEnum(ResourceStatus) status?: ResourceStatus;
  @IsOptional() @IsString() location?: string;
  @IsOptional() @IsString() color?: string;
  @IsOptional() @IsDateString() date?: string;
  @IsOptional() @IsNumber() @Min(0) costPerDay?: number;
  @IsOptional() @IsString() notes?: string;
}
export class UpdateResourceDto extends PartialType(CreateResourceDto) {}

export class SetResourceDisposalDto {
  @IsBoolean() dispose: boolean;
}
