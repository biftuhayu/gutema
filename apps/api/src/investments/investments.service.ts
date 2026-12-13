import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  EntityManager,
  Repository,
} from 'typeorm';
import { User } from '../users/user.entity';
import {
  AssetStatus,
  Investment,
  InvestmentAsset,
  InvestmentProject,
  InvestmentReport,
  InvestmentReturn,
  InvestmentStatus,
  InvestmentTransaction,
  InvestmentTransactionType,
  InvestmentTypeRecord,
  Investor,
  ProjectExpense,
  ProjectRevenue,
  ProjectStatus,
  RiskAssessment,
  RiskStatus,
} from './investment-domain.entities';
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

const investmentTypes = [
  ['business', 'Business'],
  ['agriculture', 'Agriculture'],
  ['real_estate', 'Real estate'],
  ['stocks', 'Stocks'],
  ['bonds', 'Bonds'],
  ['plc', 'PLC'],
  ['cooperative', 'Cooperative'],
  ['energy', 'Energy'],
  ['import_export', 'Import and export'],
  ['financial', 'Financial'],
  ['other', 'Other'],
] as const;

@Injectable()
export class InvestmentsService implements OnModuleInit {
  constructor(
    @InjectRepository(User) private readonly usersRepo: Repository<User>,
    @InjectRepository(Investor) private readonly investorsRepo: Repository<Investor>,
    @InjectRepository(InvestmentTypeRecord)
    private readonly typesRepo: Repository<InvestmentTypeRecord>,
    @InjectRepository(InvestmentProject)
    private readonly projectsRepo: Repository<InvestmentProject>,
    @InjectRepository(Investment)
    private readonly investmentsRepo: Repository<Investment>,
    @InjectRepository(InvestmentTransaction)
    private readonly transactionsRepo: Repository<InvestmentTransaction>,
    @InjectRepository(ProjectExpense)
    private readonly expensesRepo: Repository<ProjectExpense>,
    @InjectRepository(ProjectRevenue)
    private readonly revenuesRepo: Repository<ProjectRevenue>,
    @InjectRepository(InvestmentAsset)
    private readonly assetsRepo: Repository<InvestmentAsset>,
    @InjectRepository(InvestmentReturn)
    private readonly returnsRepo: Repository<InvestmentReturn>,
    @InjectRepository(RiskAssessment)
    private readonly risksRepo: Repository<RiskAssessment>,
    @InjectRepository(InvestmentReport)
    private readonly reportsRepo: Repository<InvestmentReport>,
  ) {}

  async onModuleInit() {
    const existingTypes = await this.typesRepo.find({ select: { code: true } });
    const existingCodes = new Set(existingTypes.map(({ code }) => code));
    const missingTypes = investmentTypes
      .map(([code, name], sortOrder) => ({
        code,
        name,
        active: true,
        sortOrder,
        description: null,
      }))
      .filter(({ code }) => !existingCodes.has(code));
    if (missingTypes.length) {
      await this.typesRepo
        .createQueryBuilder()
        .insert()
        .values(missingTypes)
        .updateEntity(false)
        .execute();
    }
  }

  listTypes() {
    return this.typesRepo.find({
      where: { active: true },
      order: { sortOrder: 'ASC', id: 'ASC' },
    });
  }

  async listAvailableUsers() {
    return this.usersRepo.find({
      where: { active: true },
      select: { id: true, name: true, email: true },
      order: { name: 'ASC', id: 'ASC' },
    });
  }

  listInvestors() {
    return this.investorsRepo.find({
      relations: { user: true },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
  }

  async createInvestor(data: CreateInvestorDto) {
    const user = await this.usersRepo.findOne({
      where: { id: data.userId, active: true },
    });
    if (!user) throw new NotFoundException('Active user not found');
    if (await this.investorsRepo.findOne({ where: { userId: user.id } })) {
      throw new ConflictException('This user already has an investor profile');
    }
    return this.investorsRepo.save(
      this.investorsRepo.create({
        userId: user.id,
        user,
        notes: data.notes?.trim() || null,
      }),
    );
  }

  async updateInvestor(id: number, data: UpdateInvestorDto) {
    const investor = await this.findInvestor(id);
    if (data.userId !== undefined && data.userId !== investor.userId) {
      const user = await this.usersRepo.findOne({
        where: { id: data.userId, active: true },
      });
      if (!user) throw new NotFoundException('Active user not found');
      const duplicate = await this.investorsRepo.findOne({
        where: { userId: user.id },
      });
      if (duplicate && duplicate.id !== investor.id) {
        throw new ConflictException('This user already has an investor profile');
      }
      investor.userId = user.id;
      investor.user = user;
    }
    if (data.notes !== undefined) investor.notes = data.notes?.trim() || null;
    return this.investorsRepo.save(investor);
  }

  async removeInvestor(id: number) {
    const investor = await this.findInvestor(id);
    if (await this.investmentsRepo.count({ where: { investorId: id } })) {
      throw new ConflictException(
        'Move or remove this investor’s allocations before deleting the profile',
      );
    }
    await this.investorsRepo.remove(investor);
    return { deleted: true };
  }

  listProjects() {
    return this.projectsRepo.find({
      relations: { investmentType: true },
      order: { startDate: 'DESC', id: 'DESC' },
    });
  }

  async createProject(data: CreateProjectDto, createdById: number) {
    this.validateDateRange(data.startDate, data.targetDate);
    const type = await this.typesRepo.findOne({
      where: { id: data.investmentTypeId, active: true },
    });
    if (!type) throw new NotFoundException('Investment type not found');
    return this.projectsRepo.save(
      this.projectsRepo.create({
        ...data,
        investmentType: type,
        targetDate: data.targetDate || null,
        status: data.status ?? ProjectStatus.Planned,
        location: data.location?.trim() || null,
        description: data.description?.trim() || null,
        createdById,
      }),
    );
  }

  async updateProject(id: number, data: UpdateProjectDto) {
    const project = await this.findProject(id);
    const startDate = data.startDate ?? project.startDate;
    const targetDate =
      data.targetDate === undefined ? project.targetDate : data.targetDate || null;
    this.validateDateRange(startDate, targetDate ?? undefined);
    if (data.name !== undefined) project.name = data.name.trim();
    if (data.investmentTypeId !== undefined) {
      const type = await this.typesRepo.findOne({
        where: { id: data.investmentTypeId, active: true },
      });
      if (!type) throw new NotFoundException('Investment type not found');
      project.investmentType = type;
      project.investmentTypeId = type.id;
    }
    if (data.location !== undefined) project.location = data.location?.trim() || null;
    if (data.description !== undefined) {
      project.description = data.description?.trim() || null;
    }
    project.startDate = startDate;
    project.targetDate = targetDate;
    if (data.status !== undefined) project.status = data.status;
    return this.projectsRepo.save(project);
  }

  async removeProject(id: number) {
    const project = await this.findProject(id);
    if (await this.investmentsRepo.count({ where: { projectId: id } })) {
      throw new ConflictException(
        'Remove this project’s investments before deleting the project',
      );
    }
    await this.projectsRepo.remove(project);
    return { deleted: true };
  }

  listInvestments() {
    return this.investmentsRepo.find({
      relations: {
        project: { investmentType: true },
        investor: { user: true },
      },
      order: { startDate: 'DESC', id: 'DESC' },
    });
  }

  async createInvestment(data: CreateInvestmentDto, createdById: number) {
    const [project, investor] = await Promise.all([
      this.findProject(data.projectId),
      this.findInvestor(data.investorId),
    ]);
    return this.investmentsRepo.manager.transaction(async (manager) => {
      const investments = manager.getRepository(Investment);
      const transactions = manager.getRepository(InvestmentTransaction);
      const amountCents = this.toCents(data.initialContribution);
      const investment = await investments.save(
        investments.create({
          projectId: project.id,
          project,
          investorId: investor.id,
          investor,
          principalBalance: amountCents / 100,
          currentValue: data.currentValue ?? amountCents / 100,
          currency: data.currency?.toUpperCase() || 'ETB',
          startDate: data.startDate,
          status: data.status ?? InvestmentStatus.Active,
          notes: data.notes?.trim() || null,
          createdById,
        }),
      );
      await transactions.save(
        transactions.create({
          investmentId: investment.id,
          investment,
          type: InvestmentTransactionType.Contribution,
          amount: amountCents / 100,
          date: data.startDate,
          note: 'Opening contribution',
          createdById,
        }),
      );
      return investment;
    });
  }

  async updateInvestment(id: number, data: UpdateInvestmentDto) {
    const investment = await this.findInvestment(id);
    const startDate = data.startDate ?? investment.startDate;
    this.validateDateRange(startDate, undefined);
    if (data.currentValue !== undefined) investment.currentValue = data.currentValue;
    investment.startDate = startDate;
    if (data.status !== undefined) investment.status = data.status;
    if (data.notes !== undefined) investment.notes = data.notes?.trim() || null;
    return this.investmentsRepo.save(investment);
  }

  async removeInvestment(id: number) {
    const investment = await this.findInvestment(id);
    await this.investmentsRepo.remove(investment);
    return { deleted: true };
  }

  listTransactions(investmentId?: number) {
    return this.transactionsRepo.find({
      where: investmentId === undefined ? {} : { investmentId },
      order: { date: 'DESC', id: 'DESC' },
    });
  }

  async createTransaction(
    investmentId: number,
    data: CreateInvestmentTransactionDto,
    createdById: number,
  ) {
    return this.investmentsRepo.manager.transaction(async (manager) => {
      const investment = await manager.getRepository(Investment).findOne({
        where: { id: investmentId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!investment) throw new NotFoundException('Investment not found');
      const amountCents = this.toCents(data.amount);
      const balanceCents = this.toCents(Number(investment.principalBalance));
      const nextBalance =
        data.type === InvestmentTransactionType.Contribution
          ? balanceCents + amountCents
          : balanceCents - amountCents;
      if (nextBalance < 0) {
        throw new BadRequestException(
          'Withdrawal cannot exceed the available principal balance',
        );
      }
      investment.principalBalance = nextBalance / 100;
      if (nextBalance === 0) investment.status = InvestmentStatus.Exited;
      await manager.getRepository(Investment).save(investment);
      return manager.getRepository(InvestmentTransaction).save(
        manager.getRepository(InvestmentTransaction).create({
          investmentId,
          investment,
          type: data.type,
          amount: amountCents / 100,
          date: data.date,
          note: data.note?.trim() || null,
          createdById,
        }),
      );
    });
  }

  async removeTransaction(id: number) {
    return this.investmentsRepo.manager.transaction(async (manager) => {
      const transactions = manager.getRepository(InvestmentTransaction);
      const transaction = await transactions.findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!transaction) throw new NotFoundException('Transaction not found');
      const investments = manager.getRepository(Investment);
      const investment = await investments.findOne({
        where: { id: transaction.investmentId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!investment) throw new NotFoundException('Investment not found');
      const balanceCents = this.toCents(Number(investment.principalBalance));
      const amountCents = this.toCents(Number(transaction.amount));
      const nextBalance =
        transaction.type === InvestmentTransactionType.Contribution
          ? balanceCents - amountCents
          : balanceCents + amountCents;
      if (nextBalance < 0) {
        throw new ConflictException(
          'This contribution has already been used by later withdrawals',
        );
      }
      investment.principalBalance = nextBalance / 100;
      if (nextBalance > 0 && investment.status === InvestmentStatus.Exited) {
        investment.status = InvestmentStatus.Active;
      }
      await investments.save(investment);
      await transactions.remove(transaction);
      return { deleted: true };
    });
  }

  listExpenses(projectId?: number) {
    return this.expensesRepo.find({
      where: projectId === undefined ? {} : { projectId },
      relations: { project: true },
      order: { date: 'DESC', id: 'DESC' },
    });
  }

  async createExpense(data: CreateProjectExpenseDto, createdById: number) {
    const project = await this.findProject(data.projectId);
    return this.expensesRepo.save(
      this.expensesRepo.create({
        ...data,
        project,
        category: data.category?.trim() || null,
        payee: data.payee?.trim() || null,
        notes: data.notes?.trim() || null,
        createdById,
      }),
    );
  }

  async updateExpense(id: number, data: UpdateProjectExpenseDto) {
    const expense = await this.expensesRepo.findOne({ where: { id } });
    if (!expense) throw new NotFoundException('Project expense not found');
    if (data.projectId !== undefined) {
      await this.findProject(data.projectId);
      expense.projectId = data.projectId;
    }
    if (data.title !== undefined) expense.title = data.title.trim();
    if (data.category !== undefined) expense.category = data.category?.trim() || null;
    if (data.amount !== undefined) expense.amount = data.amount;
    if (data.date !== undefined) expense.date = data.date;
    if (data.payee !== undefined) expense.payee = data.payee?.trim() || null;
    if (data.notes !== undefined) expense.notes = data.notes?.trim() || null;
    return this.expensesRepo.save(expense);
  }

  async removeExpense(id: number) {
    const expense = await this.expensesRepo.findOne({ where: { id } });
    if (!expense) throw new NotFoundException('Project expense not found');
    await this.expensesRepo.remove(expense);
    return { deleted: true };
  }

  listRevenues(projectId?: number) {
    return this.revenuesRepo.find({
      where: projectId === undefined ? {} : { projectId },
      relations: { project: true },
      order: { date: 'DESC', id: 'DESC' },
    });
  }

  async createRevenue(data: CreateProjectRevenueDto, createdById: number) {
    const project = await this.findProject(data.projectId);
    return this.revenuesRepo.save(
      this.revenuesRepo.create({
        ...data,
        project,
        category: data.category?.trim() || null,
        source: data.source?.trim() || null,
        notes: data.notes?.trim() || null,
        createdById,
      }),
    );
  }

  async updateRevenue(id: number, data: UpdateProjectRevenueDto) {
    const revenue = await this.revenuesRepo.findOne({ where: { id } });
    if (!revenue) throw new NotFoundException('Project revenue not found');
    if (data.projectId !== undefined) {
      await this.findProject(data.projectId);
      revenue.projectId = data.projectId;
    }
    if (data.title !== undefined) revenue.title = data.title.trim();
    if (data.category !== undefined) revenue.category = data.category?.trim() || null;
    if (data.amount !== undefined) revenue.amount = data.amount;
    if (data.date !== undefined) revenue.date = data.date;
    if (data.source !== undefined) revenue.source = data.source?.trim() || null;
    if (data.notes !== undefined) revenue.notes = data.notes?.trim() || null;
    return this.revenuesRepo.save(revenue);
  }

  async removeRevenue(id: number) {
    const revenue = await this.revenuesRepo.findOne({ where: { id } });
    if (!revenue) throw new NotFoundException('Project revenue not found');
    await this.revenuesRepo.remove(revenue);
    return { deleted: true };
  }

  listAssets(projectId?: number) {
    return this.assetsRepo.find({
      where: projectId === undefined ? {} : { projectId },
      relations: { project: true },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
  }

  async createAsset(data: CreateInvestmentAssetDto, createdById: number) {
    const project = await this.findProject(data.projectId);
    return this.assetsRepo.save(
      this.assetsRepo.create({
        ...data,
        project,
        category: data.category?.trim() || null,
        status: data.status ?? AssetStatus.Active,
        notes: data.notes?.trim() || null,
        createdById,
      }),
    );
  }

  async updateAsset(id: number, data: UpdateInvestmentAssetDto) {
    const asset = await this.assetsRepo.findOne({ where: { id } });
    if (!asset) throw new NotFoundException('Investment asset not found');
    if (data.projectId !== undefined) {
      const project = await this.findProject(data.projectId);
      asset.projectId = project.id;
      asset.project = project;
    }
    if (data.name !== undefined) asset.name = data.name.trim();
    if (data.category !== undefined) asset.category = data.category?.trim() || null;
    if (data.purchaseDate !== undefined) asset.purchaseDate = data.purchaseDate;
    if (data.purchaseValue !== undefined) asset.purchaseValue = data.purchaseValue;
    if (data.currentValue !== undefined) asset.currentValue = data.currentValue;
    if (data.status !== undefined) asset.status = data.status;
    if (data.notes !== undefined) asset.notes = data.notes?.trim() || null;
    return this.assetsRepo.save(asset);
  }

  async removeAsset(id: number) {
    const asset = await this.assetsRepo.findOne({ where: { id } });
    if (!asset) throw new NotFoundException('Investment asset not found');
    await this.assetsRepo.remove(asset);
    return { deleted: true };
  }

  listReturns(investmentId?: number) {
    return this.returnsRepo.find({
      where: investmentId === undefined ? {} : { investmentId },
      relations: { investment: { project: true, investor: { user: true } } },
      order: { date: 'DESC', id: 'DESC' },
    });
  }

  async createReturn(
    investmentId: number,
    data: CreateInvestmentReturnDto,
    createdById: number,
  ) {
    const investment = await this.findInvestment(investmentId);
    return this.returnsRepo.save(
      this.returnsRepo.create({
        ...data,
        investment,
        investmentId,
        notes: data.notes?.trim() || null,
        createdById,
      }),
    );
  }

  async removeReturn(id: number) {
    const investmentReturn = await this.returnsRepo.findOne({ where: { id } });
    if (!investmentReturn) throw new NotFoundException('Investment return not found');
    await this.returnsRepo.remove(investmentReturn);
    return { deleted: true };
  }

  listRisks(projectId?: number) {
    return this.risksRepo.find({
      where: projectId === undefined ? {} : { projectId },
      relations: { project: true },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
  }

  async createRisk(data: CreateRiskAssessmentDto, createdById: number) {
    const project = await this.findProject(data.projectId);
    return this.risksRepo.save(
      this.risksRepo.create({
        ...data,
        project,
        category: data.category?.trim() || null,
        mitigation: data.mitigation?.trim() || null,
        status: data.status ?? RiskStatus.Open,
        reviewDate: data.reviewDate || null,
        createdById,
      }),
    );
  }

  async updateRisk(id: number, data: UpdateRiskAssessmentDto) {
    const risk = await this.risksRepo.findOne({ where: { id } });
    if (!risk) throw new NotFoundException('Risk assessment not found');
    if (data.projectId !== undefined) {
      const project = await this.findProject(data.projectId);
      risk.projectId = project.id;
      risk.project = project;
    }
    if (data.title !== undefined) risk.title = data.title.trim();
    if (data.category !== undefined) risk.category = data.category?.trim() || null;
    if (data.likelihood !== undefined) risk.likelihood = data.likelihood;
    if (data.impact !== undefined) risk.impact = data.impact;
    if (data.mitigation !== undefined) {
      risk.mitigation = data.mitigation?.trim() || null;
    }
    if (data.status !== undefined) risk.status = data.status;
    if (data.reviewDate !== undefined) risk.reviewDate = data.reviewDate || null;
    return this.risksRepo.save(risk);
  }

  async removeRisk(id: number) {
    const risk = await this.risksRepo.findOne({ where: { id } });
    if (!risk) throw new NotFoundException('Risk assessment not found');
    await this.risksRepo.remove(risk);
    return { deleted: true };
  }

  listReports() {
    return this.reportsRepo.find({ order: { createdAt: 'DESC', id: 'DESC' } });
  }

  async createReport(
    data: CreateReportDto,
    createdById: number,
  ) {
    this.validateDateRange(data.periodStart, data.periodEnd);
    const [investmentTotals, expenseTotals, revenueTotals, returnsTotal, riskCount] =
      await Promise.all([
        this.investmentsRepo
          .createQueryBuilder('investment')
          .select('COALESCE(SUM(investment.principalBalance), 0)', 'principal')
          .addSelect('COALESCE(SUM(investment.currentValue), 0)', 'currentValue')
          .getRawOne(),
        this.sumProjectAmounts(this.expensesRepo, data.periodStart, data.periodEnd),
        this.sumProjectAmounts(this.revenuesRepo, data.periodStart, data.periodEnd),
        this.sumReturns(data.periodStart, data.periodEnd),
        this.risksRepo.count({ where: { status: RiskStatus.Open } }),
      ]);
    const reportData = {
      investmentCount: await this.investmentsRepo.count(),
      projectCount: await this.projectsRepo.count(),
      investorCount: await this.investorsRepo.count(),
      principalBalance: Number(investmentTotals.principal),
      currentValue: Number(investmentTotals.currentValue),
      expenses: Number(expenseTotals?.total ?? 0),
      revenues: Number(revenueTotals?.total ?? 0),
      recordedReturns: Number(returnsTotal?.total ?? 0),
      openRisks: riskCount,
    };
    return this.reportsRepo.save(
      this.reportsRepo.create({
        title: data.title.trim(),
        reportType: 'portfolio_summary',
        periodStart: data.periodStart || null,
        periodEnd: data.periodEnd || null,
        data: reportData,
        createdById,
      }),
    );
  }

  async removeReport(id: number) {
    const report = await this.reportsRepo.findOne({ where: { id } });
    if (!report) throw new NotFoundException('Report not found');
    await this.reportsRepo.remove(report);
    return { deleted: true };
  }

  private sumProjectAmounts(
    repository: Repository<ProjectExpense | ProjectRevenue>,
    start?: string | null,
    end?: string | null,
  ) {
    const query = repository
      .createQueryBuilder('entry')
      .select('COALESCE(SUM(entry.amount), 0)', 'total');
    if (start) query.andWhere('entry.date >= :start', { start });
    if (end) query.andWhere('entry.date <= :end', { end });
    return query.getRawOne<{ total: string }>();
  }

  private sumReturns(
    start?: string | null,
    end?: string | null,
  ) {
    const query = this.returnsRepo
      .createQueryBuilder('investmentReturn')
      .select('COALESCE(SUM(investmentReturn.amount), 0)', 'total');
    if (start) query.andWhere('investmentReturn.date >= :start', { start });
    if (end) query.andWhere('investmentReturn.date <= :end', { end });
    return query.getRawOne<{ total: string }>();
  }

  private validateDateRange(start?: string | null, end?: string | null) {
    if (start && end && end < start) {
      throw new BadRequestException('End date cannot be before start date');
    }
  }

  private toCents(value: number) {
    return Math.round(Number(value) * 100);
  }

  private findInvestor(id: number) {
    return this.investorsRepo.findOneOrFail({
      where: { id },
      relations: { user: true },
    }).catch((error: unknown) => {
      if (error instanceof Error && error.name === 'EntityNotFoundError') {
        throw new NotFoundException('Investor not found');
      }
      throw error;
    });
  }

  private findProject(id: number) {
    return this.projectsRepo.findOneOrFail({
      where: { id },
      relations: { investmentType: true },
    }).catch((error: unknown) => {
      if (error instanceof Error && error.name === 'EntityNotFoundError') {
        throw new NotFoundException('Project not found');
      }
      throw error;
    });
  }

  private findInvestment(id: number) {
    return this.investmentsRepo.findOneOrFail({
      where: { id },
      relations: { project: true, investor: { user: true } },
    }).catch((error: unknown) => {
      if (error instanceof Error && error.name === 'EntityNotFoundError') {
        throw new NotFoundException('Investment not found');
      }
      throw error;
    });
  }
}
