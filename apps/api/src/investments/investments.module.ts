import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/user.entity';
import {
  Investment,
  InvestmentAsset,
  InvestmentProject,
  InvestmentReport,
  InvestmentReturn,
  InvestmentTransaction,
  InvestmentTypeRecord,
  Investor,
  ProjectExpense,
  ProjectRevenue,
  RiskAssessment,
} from './investment-domain.entities';
import { InvestmentsController } from './investments.controller';
import { InvestmentsService } from './investments.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Investor,
      InvestmentTypeRecord,
      InvestmentProject,
      Investment,
      InvestmentTransaction,
      ProjectExpense,
      ProjectRevenue,
      InvestmentAsset,
      InvestmentReturn,
      RiskAssessment,
      InvestmentReport,
    ]),
  ],
  controllers: [InvestmentsController],
  providers: [InvestmentsService],
  exports: [InvestmentsService],
})
export class InvestmentsModule {}
