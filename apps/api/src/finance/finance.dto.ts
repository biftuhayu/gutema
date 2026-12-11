import { PartialType } from '@nestjs/mapped-types';
import { IsDateString, IsEnum, IsInt, IsNumber, IsOptional, IsPositive, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { DebtDirection } from './debt.entity';
import { SavingsAccountStatus, SavingsLogoFit, SavingsLogoScale } from './savings-goal.entity';
import { SavingsDatePrecision } from './savings-contribution.entity';
import { TxType } from './transaction.entity';
import { InvestmentStatus, InvestmentType } from './investment-initiative.entity';
import { BusinessSector, BusinessStatus } from './business-initiative.entity';

export class CreateOtherSavingDto {
  @IsString() @MinLength(2) @MaxLength(120) name: string;
  @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() amount: number;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() period?: string;
  @IsOptional() @IsEnum(SavingsDatePrecision) datePrecision?: SavingsDatePrecision;
}

export class UpdateOtherSavingDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120) name?: string;
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() amount?: number;
  @IsOptional() @IsString() description?: string | null;
  @IsOptional() @IsString() period?: string;
  @IsOptional() @IsEnum(SavingsDatePrecision) datePrecision?: SavingsDatePrecision;
}

export class CreateEdirNameDto {
  @IsString() @MinLength(2) @MaxLength(255) name: string;
}

export class UpdateEdirNameDto {
  @IsString() @MinLength(2) @MaxLength(255) name: string;
}

export class CreateSavingsGoalDto {
  @IsString() @MinLength(2) name: string;
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) targetAmount?: number;
  @IsOptional() @IsString() @MaxLength(120) bankName?: string;
  @IsOptional() @IsString() @MaxLength(64) accountNumber?: string;
  @IsOptional() @IsEnum(SavingsAccountStatus) accountStatus?: SavingsAccountStatus;
  @IsOptional() @IsEnum(SavingsLogoFit) logoFit?: SavingsLogoFit;
  @IsOptional() @IsEnum(SavingsLogoScale) logoScale?: SavingsLogoScale;
  @IsOptional() @IsDateString() targetDate?: string;
  @IsOptional() @IsString() description?: string;
}

export class UpdateSavingsAccountDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120) name?: string;
  @IsOptional() @IsString() @MaxLength(120) bankName?: string | null;
  @IsOptional() @IsString() @MaxLength(64) accountNumber?: string | null;
  @IsOptional() @IsEnum(SavingsAccountStatus) accountStatus?: SavingsAccountStatus;
  @IsOptional() @IsEnum(SavingsLogoFit) logoFit?: SavingsLogoFit;
  @IsOptional() @IsEnum(SavingsLogoScale) logoScale?: SavingsLogoScale;
}

export class UpdateSavingsGoalDto {
  @IsOptional() @IsString() @MinLength(2) name?: string;
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) targetAmount?: number;
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) currentAmount?: number;
  @IsOptional() @IsDateString() targetDate?: string | null;
  @IsOptional() @IsString() description?: string | null;
}

export class CreateSavingsContributionDto {
  @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() amount: number;
  @IsOptional() @IsDateString() date?: string;
  @IsOptional() @IsString() period?: string;
  @IsOptional() @IsEnum(SavingsDatePrecision) datePrecision?: SavingsDatePrecision;
}

export class UpdateSavingsContributionMonthDto {
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) amount: number;
}

export class CreateTransactionDto {
  @IsEnum(TxType) type: TxType;
  @IsString() @MinLength(2) category: string;
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) amount: number;
  @IsOptional() @IsString() description?: string;
  @IsDateString() date: string;
  @IsOptional() @IsInt() tourId?: number;
}
export class UpdateTransactionDto extends PartialType(CreateTransactionDto) {}

export class CreateDebtDto {
  @IsEnum(DebtDirection) direction: DebtDirection;
  @IsString() @MinLength(2) @MaxLength(120) title: string;
  @IsString() @MinLength(2) @MaxLength(120) counterparty: string;
  @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() @Max(9999999999.99) principalAmount: number;
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(999.99) annualInterestRate?: number | null;
  @IsDateString() startDate: string;
  @IsOptional() @IsDateString() dueDate?: string | null;
  @IsOptional() @IsString() @MaxLength(500) description?: string | null;
}

export class UpdateDebtDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120) title?: string;
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120) counterparty?: string;
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(999.99) annualInterestRate?: number | null;
  @IsOptional() @IsDateString() startDate?: string;
  @IsOptional() @IsDateString() dueDate?: string | null;
  @IsOptional() @IsString() @MaxLength(500) description?: string | null;
}

export class CreateDebtPaymentDto {
  @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() @Max(9999999999.99) amount: number;
  @IsDateString() date: string;
  @IsOptional() @IsString() @MaxLength(500) note?: string | null;
}

export class CreateInvestmentDto {
  @IsString() @MinLength(2) @MaxLength(120) title: string;
  @IsEnum(InvestmentType) type: InvestmentType;
  @IsOptional() @IsString() @MaxLength(120) provider?: string | null;
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(9999999999.99) investedAmount: number;
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(9999999999.99) currentValue?: number;
  @IsDateString() startDate: string;
  @IsOptional() @IsDateString() targetDate?: string | null;
  @IsOptional() @IsEnum(InvestmentStatus) status?: InvestmentStatus;
  @IsOptional() @IsString() @MaxLength(500) description?: string | null;
}

export class UpdateInvestmentDto extends PartialType(CreateInvestmentDto) {}

export class CreateBusinessInitiativeDto {
  @IsString() @MinLength(2) @MaxLength(120) title: string;
  @IsEnum(BusinessSector) sector: BusinessSector;
  @IsOptional() @IsString() @MaxLength(160) location?: string | null;
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(9999999999.99) capitalInvested: number;
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(9999999999.99) revenueToDate: number;
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(9999999999.99) operatingCosts: number;
  @IsDateString() startDate: string;
  @IsOptional() @IsEnum(BusinessStatus) status?: BusinessStatus;
  @IsOptional() @IsString() @MaxLength(500) description?: string | null;
}

export class UpdateBusinessInitiativeDto extends PartialType(
  CreateBusinessInitiativeDto,
) {}
