import { PartialType } from '@nestjs/mapped-types';
import { IsDateString, IsEnum, IsInt, IsNumber, IsOptional, IsPositive, IsString, MaxLength, Min, MinLength } from 'class-validator';
import { SavingsAccountStatus } from './savings-goal.entity';
import { TxType } from './transaction.entity';

export class CreateOtherSavingDto {
  @IsString() @MinLength(2) @MaxLength(120) name: string;
  @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() amount: number;
  @IsOptional() @IsString() description?: string;
}

export class UpdateOtherSavingDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120) name?: string;
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() amount?: number;
  @IsOptional() @IsString() description?: string | null;
}

export class CreateSavingsGoalDto {
  @IsString() @MinLength(2) name: string;
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() targetAmount?: number;
  @IsOptional() @IsString() @MaxLength(120) bankName?: string;
  @IsOptional() @IsString() @MaxLength(64) accountNumber?: string;
  @IsOptional() @IsEnum(SavingsAccountStatus) accountStatus?: SavingsAccountStatus;
  @IsOptional() @IsDateString() targetDate?: string;
  @IsOptional() @IsString() description?: string;
}

export class UpdateSavingsAccountDto {
  @IsOptional() @IsString() @MaxLength(120) bankName?: string | null;
  @IsOptional() @IsString() @MaxLength(64) accountNumber?: string | null;
  @IsOptional() @IsEnum(SavingsAccountStatus) accountStatus?: SavingsAccountStatus;
}

export class UpdateSavingsGoalDto {
  @IsOptional() @IsString() @MinLength(2) name?: string;
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() targetAmount?: number;
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) currentAmount?: number;
  @IsOptional() @IsDateString() targetDate?: string | null;
  @IsOptional() @IsString() description?: string | null;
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
