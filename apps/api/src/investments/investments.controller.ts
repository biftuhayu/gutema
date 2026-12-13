import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import { Roles } from '../common/decorators';
import { Role } from '../common/roles';
import {
  CreateInvestmentAssetDto,
  CreateInvestmentDto,
  CreateInvestmentReturnDto,
  CreateInvestmentTransactionDto,
  CreateInvestorDto,
  CreateProjectDto,
  CreateProjectExpenseDto,
  CreateProjectRevenueDto,
  CreateReportDto,
  CreateRiskAssessmentDto,
  UpdateInvestmentAssetDto,
  UpdateInvestmentDto,
  UpdateInvestorDto,
  UpdateProjectDto,
  UpdateProjectExpenseDto,
  UpdateProjectRevenueDto,
  UpdateRiskAssessmentDto,
} from './investment.dto';
import { InvestmentsService } from './investments.service';

type AuthenticatedRequest = { user: { id: number } };

@Controller('investment-management')
export class InvestmentsController {
  constructor(private readonly investments: InvestmentsService) {}

  @Get('types')
  listTypes() {
    return this.investments.listTypes();
  }

  @Get('users')
  @Roles(Role.Admin, Role.Operator)
  listAvailableUsers() {
    return this.investments.listAvailableUsers();
  }

  @Get('investors')
  listInvestors() {
    return this.investments.listInvestors();
  }

  @Post('investors')
  @Roles(Role.Admin, Role.Operator)
  createInvestor(@Body() dto: CreateInvestorDto) {
    return this.investments.createInvestor(dto);
  }

  @Patch('investors/:id')
  @Roles(Role.Admin, Role.Operator)
  updateInvestor(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateInvestorDto,
  ) {
    return this.investments.updateInvestor(id, dto);
  }

  @Delete('investors/:id')
  @Roles(Role.Admin)
  removeInvestor(@Param('id', ParseIntPipe) id: number) {
    return this.investments.removeInvestor(id);
  }

  @Get('projects')
  listProjects() {
    return this.investments.listProjects();
  }

  @Post('projects')
  @Roles(Role.Admin, Role.Operator)
  createProject(@Body() dto: CreateProjectDto, @Req() req: AuthenticatedRequest) {
    return this.investments.createProject(dto, req.user.id);
  }

  @Patch('projects/:id')
  @Roles(Role.Admin, Role.Operator)
  updateProject(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProjectDto,
  ) {
    return this.investments.updateProject(id, dto);
  }

  @Delete('projects/:id')
  @Roles(Role.Admin)
  removeProject(@Param('id', ParseIntPipe) id: number) {
    return this.investments.removeProject(id);
  }

  @Get('investments')
  listInvestments() {
    return this.investments.listInvestments();
  }

  @Post('investments')
  @Roles(Role.Admin, Role.Operator)
  createInvestment(
    @Body() dto: CreateInvestmentDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.investments.createInvestment(dto, req.user.id);
  }

  @Patch('investments/:id')
  @Roles(Role.Admin, Role.Operator)
  updateInvestment(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateInvestmentDto,
  ) {
    return this.investments.updateInvestment(id, dto);
  }

  @Delete('investments/:id')
  @Roles(Role.Admin)
  removeInvestment(@Param('id', ParseIntPipe) id: number) {
    return this.investments.removeInvestment(id);
  }

  @Get('investments/:id/transactions')
  listTransactions(@Param('id', ParseIntPipe) id: number) {
    return this.investments.listTransactions(id);
  }

  @Get('transactions')
  listAllTransactions() {
    return this.investments.listTransactions();
  }

  @Post('investments/:id/transactions')
  @Roles(Role.Admin, Role.Operator)
  createTransaction(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateInvestmentTransactionDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.investments.createTransaction(id, dto, req.user.id);
  }

  @Delete('transactions/:id')
  @Roles(Role.Admin)
  removeTransaction(@Param('id', ParseIntPipe) id: number) {
    return this.investments.removeTransaction(id);
  }

  @Get('projects/expenses')
  listExpenses() {
    return this.investments.listExpenses();
  }

  @Post('projects/expenses')
  @Roles(Role.Admin, Role.Operator)
  createExpense(
    @Body() dto: CreateProjectExpenseDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.investments.createExpense(dto, req.user.id);
  }

  @Patch('projects/expenses/:id')
  @Roles(Role.Admin, Role.Operator)
  updateExpense(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProjectExpenseDto,
  ) {
    return this.investments.updateExpense(id, dto);
  }

  @Delete('projects/expenses/:id')
  @Roles(Role.Admin)
  removeExpense(@Param('id', ParseIntPipe) id: number) {
    return this.investments.removeExpense(id);
  }

  @Get('projects/revenues')
  listRevenues() {
    return this.investments.listRevenues();
  }

  @Post('projects/revenues')
  @Roles(Role.Admin, Role.Operator)
  createRevenue(
    @Body() dto: CreateProjectRevenueDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.investments.createRevenue(dto, req.user.id);
  }

  @Patch('projects/revenues/:id')
  @Roles(Role.Admin, Role.Operator)
  updateRevenue(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProjectRevenueDto,
  ) {
    return this.investments.updateRevenue(id, dto);
  }

  @Delete('projects/revenues/:id')
  @Roles(Role.Admin)
  removeRevenue(@Param('id', ParseIntPipe) id: number) {
    return this.investments.removeRevenue(id);
  }

  @Get('projects/assets')
  listAssets() {
    return this.investments.listAssets();
  }

  @Post('projects/assets')
  @Roles(Role.Admin, Role.Operator)
  createAsset(
    @Body() dto: CreateInvestmentAssetDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.investments.createAsset(dto, req.user.id);
  }

  @Patch('projects/assets/:id')
  @Roles(Role.Admin, Role.Operator)
  updateAsset(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateInvestmentAssetDto,
  ) {
    return this.investments.updateAsset(id, dto);
  }

  @Delete('projects/assets/:id')
  @Roles(Role.Admin)
  removeAsset(@Param('id', ParseIntPipe) id: number) {
    return this.investments.removeAsset(id);
  }

  @Get('investments/:id/returns')
  listReturns(@Param('id', ParseIntPipe) id: number) {
    return this.investments.listReturns(id);
  }

  @Get('returns')
  listAllReturns() {
    return this.investments.listReturns();
  }

  @Post('investments/:id/returns')
  @Roles(Role.Admin, Role.Operator)
  createReturn(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateInvestmentReturnDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.investments.createReturn(id, dto, req.user.id);
  }

  @Delete('returns/:id')
  @Roles(Role.Admin)
  removeReturn(@Param('id', ParseIntPipe) id: number) {
    return this.investments.removeReturn(id);
  }

  @Get('projects/risks')
  listRisks() {
    return this.investments.listRisks();
  }

  @Post('projects/risks')
  @Roles(Role.Admin, Role.Operator)
  createRisk(
    @Body() dto: CreateRiskAssessmentDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.investments.createRisk(dto, req.user.id);
  }

  @Patch('projects/risks/:id')
  @Roles(Role.Admin, Role.Operator)
  updateRisk(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRiskAssessmentDto,
  ) {
    return this.investments.updateRisk(id, dto);
  }

  @Delete('projects/risks/:id')
  @Roles(Role.Admin)
  removeRisk(@Param('id', ParseIntPipe) id: number) {
    return this.investments.removeRisk(id);
  }

  @Get('reports')
  listReports() {
    return this.investments.listReports();
  }

  @Post('reports')
  @Roles(Role.Admin, Role.Operator)
  createReport(
    @Body() dto: CreateReportDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.investments.createReport(dto, req.user.id);
  }

  @Delete('reports/:id')
  @Roles(Role.Admin)
  removeReport(@Param('id', ParseIntPipe) id: number) {
    return this.investments.removeReport(id);
  }
}
