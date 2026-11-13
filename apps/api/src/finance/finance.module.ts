import { BadRequestException, Body, Controller, Delete, Get, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrudService } from '../common/crud.service';
import { Roles } from '../common/decorators';
import { Role } from '../common/roles';
import { CreateOtherSavingDto, CreateSavingsContributionDto, CreateSavingsGoalDto, CreateTransactionDto, UpdateOtherSavingDto, UpdateSavingsAccountDto, UpdateSavingsGoalDto, UpdateTransactionDto } from './finance.dto';
import { OtherSaving } from './other-saving.entity';
import { SavingsGoal } from './savings-goal.entity';
import { Transaction, TxType } from './transaction.entity';

@Injectable()
export class FinanceService extends CrudService<Transaction> {
  constructor(
    @InjectRepository(Transaction) repo: Repository<Transaction>,
    @InjectRepository(SavingsGoal) private savingsRepo: Repository<SavingsGoal>,
    @InjectRepository(OtherSaving) private otherSavingsRepo: Repository<OtherSaving>,
  ) {
    super(repo);
  }

  listOtherSavings() {
    return this.otherSavingsRepo.find({ order: { createdAt: 'DESC', id: 'DESC' } });
  }

  createOtherSaving(data: CreateOtherSavingDto, createdById: number, createdBy: string) {
    return this.otherSavingsRepo.save(this.otherSavingsRepo.create({
      ...data,
      description: data.description ?? null,
      createdById,
      createdBy,
    }));
  }

  async updateOtherSaving(id: number, data: UpdateOtherSavingDto) {
    const saving = await this.otherSavingsRepo.findOne({ where: { id } });
    if (!saving) throw new NotFoundException('Other saving not found');
    if (data.name !== undefined) saving.name = data.name.trim();
    if (data.amount !== undefined) saving.amount = data.amount;
    if (data.description !== undefined) saving.description = data.description?.trim() || null;
    return this.otherSavingsRepo.save(saving);
  }

  async removeOtherSaving(id: number) {
    const saving = await this.otherSavingsRepo.findOne({ where: { id } });
    if (!saving) throw new NotFoundException('Other saving not found');
    await this.otherSavingsRepo.remove(saving);
    return { deleted: true };
  }

  listSavingsGoals() {
    return this.savingsRepo.find({ order: { createdAt: 'DESC', id: 'DESC' } });
  }

  createSavingsGoal(data: CreateSavingsGoalDto, createdById: number, createdBy: string) {
    return this.savingsRepo.save(this.savingsRepo.create({
      ...data,
      targetAmount: data.targetAmount ?? null,
      targetDate: data.targetDate ?? null,
      description: data.description ?? null,
      currentAmount: 0,
      createdById,
      createdBy,
    }));
  }

  async updateSavingsAccount(id: number, data: UpdateSavingsAccountDto) {
    const goal = await this.savingsRepo.findOne({ where: { id } });
    if (!goal) throw new NotFoundException('Savings account not found');
    if (data.bankName !== undefined) goal.bankName = data.bankName?.trim() || null;
    if (data.accountNumber !== undefined) goal.accountNumber = data.accountNumber?.trim() || null;
    if (data.accountStatus !== undefined) goal.accountStatus = data.accountStatus;
    return this.savingsRepo.save(goal);
  }

  async updateSavingsGoal(id: number, data: UpdateSavingsGoalDto) {
    const goal = await this.savingsRepo.findOne({ where: { id } });
    if (!goal) throw new NotFoundException('Savings goal not found');
    if (data.name !== undefined) goal.name = data.name;
    if (data.targetAmount !== undefined) goal.targetAmount = data.targetAmount;
    if (data.currentAmount !== undefined) goal.currentAmount = data.currentAmount;
    if (data.targetDate !== undefined) goal.targetDate = data.targetDate || null;
    if (data.description !== undefined) goal.description = data.description?.trim() || null;
    return this.savingsRepo.save(goal);
  }

  async addSavingsContribution(id: number, amount: number) {
    const result = await this.savingsRepo.increment({ id }, 'currentAmount', amount);
    if (!result.affected) throw new NotFoundException('Savings goal not found');
    const goal = await this.savingsRepo.findOne({ where: { id } });
    if (!goal) throw new NotFoundException('Savings goal not found');
    return goal;
  }

  createTransaction(data: CreateTransactionDto, createdById: number, createdBy: string) {
    this.validateTransactionAmount(data.type, data.amount);
    return this.repo.save(this.repo.create({ ...data, createdById, createdBy }));
  }

  async updateTransaction(id: number, data: UpdateTransactionDto) {
    const transaction = await this.findOne(id);
    this.validateTransactionAmount(
      data.type ?? transaction.type,
      data.amount ?? transaction.amount,
    );
    return this.repo.save(this.repo.merge(transaction, data));
  }

  private validateTransactionAmount(type: TxType, amount: number) {
    if (type === TxType.Income && amount === 0) {
      throw new BadRequestException('Income amount must be greater than zero');
    }
  }

  async removeSavingsGoal(id: number) {
    const goal = await this.savingsRepo.findOne({ where: { id } });
    if (!goal) throw new NotFoundException('Savings goal not found');
    await this.savingsRepo.remove(goal);
    return { deleted: true };
  }

  list(type?: string, tourId?: number, from?: string, to?: string) {
    const query = this.repo.createQueryBuilder('transaction').leftJoinAndSelect('transaction.tour', 'tour');
    if (type) query.andWhere('transaction.type = :type', { type });
    if (tourId) query.andWhere('transaction.tourId = :tourId', { tourId });
    if (from) query.andWhere('transaction.date >= :from', { from });
    if (to) query.andWhere('transaction.date <= :to', { to });
    return query.orderBy('transaction.date', 'DESC').addOrderBy('transaction.id', 'DESC').getMany();
  }

  async summary() {
    const totals = await this.repo
      .createQueryBuilder('t')
      .select('t.type', 'type')
      .addSelect('SUM(t.amount)', 'total')
      .groupBy('t.type')
      .getRawMany();
    const sum = (type: string) => Number(totals.find((r) => r.type === type)?.total ?? 0);

    const monthlyRaw = await this.repo
      .createQueryBuilder('t')
      .select("DATE_FORMAT(t.date, '%Y-%m')", 'month')
      .addSelect('t.type', 'type')
      .addSelect('SUM(t.amount)', 'total')
      .groupBy('month')
      .addGroupBy('t.type')
      .orderBy('month', 'DESC')
      .limit(24)
      .getRawMany();

    const byMonth = new Map<string, { month: string; income: number; expense: number }>();
    for (const r of monthlyRaw) {
      const row = byMonth.get(r.month) ?? { month: r.month, income: 0, expense: 0 };
      row[r.type as 'income' | 'expense'] = Number(r.total);
      byMonth.set(r.month, row);
    }

    const incomeByCategory = await this.repo
      .createQueryBuilder('t')
      .select('t.category', 'category')
      .addSelect('SUM(t.amount)', 'total')
      .where('t.type = :type', { type: 'income' })
      .groupBy('t.category')
      .orderBy('total', 'DESC')
      .getRawMany();

    return {
      income: sum('income'),
      expense: sum('expense'),
      balance: sum('income') - sum('expense'),
      monthly: [...byMonth.values()].slice(0, 12),
      incomeByCategory: incomeByCategory.map((row) => ({
        category: row.category,
        total: Number(row.total),
      })),
    };
  }
}

@Controller('finance')
export class FinanceController {
  constructor(private svc: FinanceService) {}

  @Get('summary') summary() { return this.svc.summary(); }

  @Get('savings/other') listOtherSavings() { return this.svc.listOtherSavings(); }

  @Post('savings/other') @Roles(Role.Admin, Role.Operator)
  createOtherSaving(@Body() dto: CreateOtherSavingDto, @Req() req: any) {
    return this.svc.createOtherSaving(dto, req.user.id, req.user.name);
  }

  @Patch('savings/other/:id') @Roles(Role.Admin, Role.Operator)
  updateOtherSaving(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateOtherSavingDto,
  ) {
    return this.svc.updateOtherSaving(id, dto);
  }

  @Delete('savings/other/:id') @Roles(Role.Admin)
  removeOtherSaving(@Param('id', ParseIntPipe) id: number) {
    return this.svc.removeOtherSaving(id);
  }

  @Get('savings') listSavingsGoals() { return this.svc.listSavingsGoals(); }

  @Post('savings') @Roles(Role.Admin, Role.Operator)
  createSavingsGoal(@Body() dto: CreateSavingsGoalDto, @Req() req: any) {
    return this.svc.createSavingsGoal(dto, req.user.id, req.user.name);
  }

  @Patch('savings/:id') @Roles(Role.Admin, Role.Operator)
  updateSavingsAccount(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSavingsAccountDto,
  ) {
    return this.svc.updateSavingsAccount(id, dto);
  }

  @Patch('savings/goals/:id') @Roles(Role.Admin, Role.Operator)
  updateSavingsGoal(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSavingsGoalDto,
  ) {
    return this.svc.updateSavingsGoal(id, dto);
  }

  @Post('savings/:id/contributions') @Roles(Role.Admin, Role.Operator)
  addSavingsContribution(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateSavingsContributionDto,
  ) {
    return this.svc.addSavingsContribution(id, dto.amount);
  }

  @Delete('savings/:id') @Roles(Role.Admin)
  removeSavingsGoal(@Param('id', ParseIntPipe) id: number) {
    return this.svc.removeSavingsGoal(id);
  }

  @Get('transactions')
  list(
    @Query('type') type?: string,
    @Query('tourId') tourId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.svc.list(type, tourId ? Number(tourId) : undefined, from, to);
  }

  @Post('transactions') @Roles(Role.Admin, Role.Operator)
  create(@Body() dto: CreateTransactionDto, @Req() req: any) {
    return this.svc.createTransaction(dto, req.user.id, req.user.name);
  }

  @Patch('transactions/:id') @Roles(Role.Admin, Role.Operator)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateTransactionDto) {
    return this.svc.updateTransaction(id, dto);
  }

  // Deleting financial records is admin-only.
  @Delete('transactions/:id') @Roles(Role.Admin)
  remove(@Param('id', ParseIntPipe) id: number) { return this.svc.remove(id); }
}

@Module({
  imports: [TypeOrmModule.forFeature([Transaction, SavingsGoal, OtherSaving])],
  controllers: [FinanceController],
  providers: [FinanceService],
})
export class FinanceModule {}
