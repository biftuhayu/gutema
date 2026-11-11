import { PartialType } from '@nestjs/mapped-types';
import { IsDateString, IsEnum, IsInt, IsNumber, IsOptional, IsPositive, IsString, MinLength } from 'class-validator';
import { TxType } from './transaction.entity';

export class CreateSavingsGoalDto {
  @IsString() @MinLength(2) name: string;
  @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() targetAmount: number;
  @IsOptional() @IsDateString() targetDate?: string;
  @IsOptional() @IsString() description?: string;
}

export class CreateSavingsContributionDto {
  @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() amount: number;
}

export class CreateTransactionDto {
  @IsEnum(TxType) type: TxType;
  @IsString() @MinLength(2) category: string;
  @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() amount: number;
  @IsOptional() @IsString() description?: string;
  @IsDateString() date: string;
  @IsOptional() @IsInt() tourId?: number;
}
export class UpdateTransactionDto extends PartialType(CreateTransactionDto) {}
