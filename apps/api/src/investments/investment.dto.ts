import { PartialType } from '@nestjs/mapped-types';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  AssetStatus,
  InvestmentReturnType,
  InvestmentStatus,
  InvestmentTransactionType,
  ProjectStatus,
  RiskStatus,
} from './investment-domain.entities';

export class CreateInvestorDto {
  @IsInt() @IsPositive() userId: number;
  @IsOptional() @IsString() @MaxLength(500) notes?: string | null;
}

export class UpdateInvestorDto extends PartialType(CreateInvestorDto) {}

export class CreateProjectDto {
  @IsString() @MinLength(2) @MaxLength(120) name: string;
  @IsInt() @IsPositive() investmentTypeId: number;
  @IsOptional() @IsString() @MaxLength(160) location?: string | null;
  @IsDateString() startDate: string;
  @IsOptional() @IsDateString() targetDate?: string | null;
  @IsOptional() @IsEnum(ProjectStatus) status?: ProjectStatus;
  @IsOptional() @IsString() @MaxLength(1000) description?: string | null;
}

export class UpdateProjectDto extends PartialType(CreateProjectDto) {}

export class CreateInvestmentDto {
  @IsInt() @IsPositive() projectId: number;
  @IsInt() @IsPositive() investorId: number;
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) @Max(999999999999.99)
  initialContribution: number;
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(999999999999.99)
  currentValue?: number;
  @IsDateString() startDate: string;
  @IsOptional() @IsString() @MaxLength(3) currency?: string;
  @IsOptional() @IsEnum(InvestmentStatus) status?: InvestmentStatus;
  @IsOptional() @IsString() @MaxLength(1000) notes?: string | null;
}

export class UpdateInvestmentDto {
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(999999999999.99)
  currentValue?: number;
  @IsOptional() @IsDateString() startDate?: string;
  @IsOptional() @IsEnum(InvestmentStatus) status?: InvestmentStatus;
  @IsOptional() @IsString() @MaxLength(1000) notes?: string | null;
}

export class CreateInvestmentTransactionDto {
  @IsEnum(InvestmentTransactionType) type: InvestmentTransactionType;
  @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() @Max(999999999999.99)
  amount: number;
  @IsDateString() date: string;
  @IsOptional() @IsString() @MaxLength(500) note?: string | null;
}

export class CreateProjectExpenseDto {
  @IsInt() @IsPositive() projectId: number;
  @IsString() @MinLength(2) @MaxLength(120) title: string;
  @IsOptional() @IsString() @MaxLength(80) category?: string | null;
  @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() @Max(999999999999.99)
  amount: number;
  @IsDateString() date: string;
  @IsOptional() @IsString() @MaxLength(120) payee?: string | null;
  @IsOptional() @IsString() @MaxLength(500) notes?: string | null;
}
export class UpdateProjectExpenseDto extends PartialType(CreateProjectExpenseDto) {}

export class CreateProjectRevenueDto {
  @IsInt() @IsPositive() projectId: number;
  @IsString() @MinLength(2) @MaxLength(120) title: string;
  @IsOptional() @IsString() @MaxLength(80) category?: string | null;
  @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() @Max(999999999999.99)
  amount: number;
  @IsDateString() date: string;
  @IsOptional() @IsString() @MaxLength(120) source?: string | null;
  @IsOptional() @IsString() @MaxLength(500) notes?: string | null;
}
export class UpdateProjectRevenueDto extends PartialType(CreateProjectRevenueDto) {}

export class CreateInvestmentAssetDto {
  @IsInt() @IsPositive() projectId: number;
  @IsString() @MinLength(2) @MaxLength(120) name: string;
  @IsOptional() @IsString() @MaxLength(80) category?: string | null;
  @IsDateString() purchaseDate: string;
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(999999999999.99)
  purchaseValue: number;
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(999999999999.99)
  currentValue: number;
  @IsOptional() @IsEnum(AssetStatus) status?: AssetStatus;
  @IsOptional() @IsString() @MaxLength(500) notes?: string | null;
}
export class UpdateInvestmentAssetDto extends PartialType(CreateInvestmentAssetDto) {}

export class CreateInvestmentReturnDto {
  @IsEnum(InvestmentReturnType) type: InvestmentReturnType;
  @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() @Max(999999999999.99)
  amount: number;
  @IsDateString() date: string;
  @IsOptional() @IsString() @MaxLength(500) notes?: string | null;
}

export class CreateRiskAssessmentDto {
  @IsInt() @IsPositive() projectId: number;
  @IsString() @MinLength(2) @MaxLength(120) title: string;
  @IsOptional() @IsString() @MaxLength(80) category?: string | null;
  @IsInt() @Min(1) @Max(5) likelihood: number;
  @IsInt() @Min(1) @Max(5) impact: number;
  @IsOptional() @IsString() @MaxLength(1000) mitigation?: string | null;
  @IsOptional() @IsEnum(RiskStatus) status?: RiskStatus;
  @IsOptional() @IsDateString() reviewDate?: string | null;
}
export class UpdateRiskAssessmentDto extends PartialType(CreateRiskAssessmentDto) {}

export class CreateReportDto {
  @IsString() @MinLength(2) @MaxLength(120) title: string;
  @IsOptional() @IsDateString() periodStart?: string | null;
  @IsOptional() @IsDateString() periodEnd?: string | null;
}
