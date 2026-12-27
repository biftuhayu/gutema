import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class CreateResourceLocationDto {
  @IsString() @MinLength(1) @MaxLength(100) name: string;
  @IsOptional() @IsInt() @Min(1) @Max(2147483647) ownerId?: number | null;
}

export class RenameResourceLocationDto {
  @IsString() @MinLength(1) @MaxLength(100) currentName: string;
  @IsString() @MinLength(1) @MaxLength(100) name: string;
  @IsOptional() @IsInt() @Min(1) @Max(2147483647) ownerId?: number | null;
}

export class DeleteResourceLocationDto {
  @IsString() @MinLength(1) @MaxLength(100) name: string;
}

export class MoveResourceLocationDto {
  @IsString() @MinLength(1) @MaxLength(100) name: string;
  @IsIn(['up', 'down']) direction: 'up' | 'down';
}
