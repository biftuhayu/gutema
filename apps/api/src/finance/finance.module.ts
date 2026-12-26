import { BadRequestException, Body, ConflictException, Controller, Delete, Get, Injectable, Module, NotFoundException, OnModuleInit, Param, ParseIntPipe, Patch, Post, Query, Req, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import type { Response } from 'express';
import { EntityManager, In, Repository } from 'typeorm';
import { CrudService } from '../common/crud.service';
import { Roles } from '../common/decorators';
import { getImageMimeType } from '../common/image.util';
import { Role } from '../common/roles';
import { CreateBusinessInitiativeDto, CreateDebtDto, CreateDebtPaymentDto, CreateEdirNameDto, CreateInvestmentDto, CreateMissedContributionDebtsDto, CreateOtherSavingDto, CreateSavingsContributionDto, CreateSavingsGoalDto, CreateTransactionDto, UpdateBusinessInitiativeDto, UpdateDebtDto, UpdateEdirNameDto, UpdateInvestmentDto, UpdateOtherSavingDto, UpdateSavingsAccountDto, UpdateSavingsContributionMonthDto, UpdateSavingsGoalDto, UpdateTransactionDto } from './finance.dto';
import { Debt, DebtDirection, DebtSource } from './debt.entity';
import { DebtPayment } from './debt-payment.entity';
import {
  InvestmentInitiative,
  InvestmentStatus,
} from './investment-initiative.entity';
import {
  BusinessInitiative,
  BusinessStatus,
} from './business-initiative.entity';
import { SavingsContribution, SavingsDatePrecision } from './savings-contribution.entity';
import { OtherSaving } from './other-saving.entity';
import { EdirName } from './edir-name.entity';
import { SavingsGoal } from './savings-goal.entity';
import { Transaction, TxType } from './transaction.entity';

@Injectable()
export class FinanceService extends CrudService<Transaction> implements OnModuleInit {
  constructor(
    @InjectRepository(Transaction) repo: Repository<Transaction>,
    @InjectRepository(SavingsGoal) private savingsRepo: Repository<SavingsGoal>,
    @InjectRepository(OtherSaving) private otherSavingsRepo: Repository<OtherSaving>,
    @InjectRepository(EdirName) private edirNamesRepo: Repository<EdirName>,
    @InjectRepository(SavingsContribution) private contributionsRepo: Repository<SavingsContribution>,
    @InjectRepository(Debt) private debtsRepo: Repository<Debt>,
    @InjectRepository(InvestmentInitiative) private investmentsRepo: Repository<InvestmentInitiative>,
    @InjectRepository(BusinessInitiative) private businessInitiativesRepo: Repository<BusinessInitiative>,
  ) {
    super(repo);
  }

  async onModuleInit() {
    const savings = await this.otherSavingsRepo.find();
    if (savings.length === 0) return;
    await this.otherSavingsRepo.manager.transaction(async (manager) => {
      for (const saving of savings) {
        await this.syncOtherSavingExpenseTransactions(manager, saving);
      }
    });
  }

  listBusinessInitiatives() {
    return this.businessInitiativesRepo.find({
      order: { startDate: 'DESC', id: 'DESC' },
    });
  }

  createBusinessInitiative(
    data: CreateBusinessInitiativeDto,
    createdById: number,
    createdBy: string,
  ) {
    return this.businessInitiativesRepo.save(
      this.businessInitiativesRepo.create({
        ...data,
        location: data.location?.trim() || null,
        status: data.status ?? BusinessStatus.Planned,
        description: data.description?.trim() || null,
        createdById,
        createdBy,
      }),
    );
  }

  async updateBusinessInitiative(
    id: number,
    data: UpdateBusinessInitiativeDto,
  ) {
    const initiative = await this.businessInitiativesRepo.findOne({
      where: { id },
    });
    if (!initiative) throw new NotFoundException('Business initiative not found');

    if (data.title !== undefined) initiative.title = data.title.trim();
    if (data.sector !== undefined) initiative.sector = data.sector;
    if (data.location !== undefined) {
      initiative.location = data.location?.trim() || null;
    }
    if (data.capitalInvested !== undefined) {
      initiative.capitalInvested = data.capitalInvested;
    }
    if (data.revenueToDate !== undefined) {
      initiative.revenueToDate = data.revenueToDate;
    }
    if (data.operatingCosts !== undefined) {
      initiative.operatingCosts = data.operatingCosts;
    }
    if (data.startDate !== undefined) initiative.startDate = data.startDate;
    if (data.status !== undefined) initiative.status = data.status;
    if (data.description !== undefined) {
      initiative.description = data.description?.trim() || null;
    }
    return this.businessInitiativesRepo.save(initiative);
  }

  async removeBusinessInitiative(id: number) {
    const initiative = await this.businessInitiativesRepo.findOne({
      where: { id },
    });
    if (!initiative) throw new NotFoundException('Business initiative not found');
    await this.businessInitiativesRepo.remove(initiative);
    return { deleted: true };
  }

  listInvestments() {
    return this.investmentsRepo.find({
      order: { startDate: 'DESC', id: 'DESC' },
    });
  }

  createInvestment(
    data: CreateInvestmentDto,
    createdById: number,
    createdBy: string,
  ) {
    this.validateInvestmentDates(data.startDate, data.targetDate ?? undefined);
    return this.investmentsRepo.save(
      this.investmentsRepo.create({
        ...data,
        provider: data.provider?.trim() || null,
        currentValue: data.currentValue ?? data.investedAmount,
        targetDate: data.targetDate || null,
        status: data.status ?? InvestmentStatus.Active,
        description: data.description?.trim() || null,
        createdById,
        createdBy,
      }),
    );
  }

  async updateInvestment(id: number, data: UpdateInvestmentDto) {
    const investment = await this.investmentsRepo.findOne({ where: { id } });
    if (!investment) throw new NotFoundException('Investment not found');

    const startDate = data.startDate ?? investment.startDate;
    const targetDate =
      data.targetDate === undefined
        ? investment.targetDate
        : data.targetDate || null;
    this.validateInvestmentDates(startDate, targetDate ?? undefined);

    if (data.title !== undefined) investment.title = data.title.trim();
    if (data.type !== undefined) investment.type = data.type;
    if (data.provider !== undefined) {
      investment.provider = data.provider?.trim() || null;
    }
    if (data.investedAmount !== undefined) {
      investment.investedAmount = data.investedAmount;
    }
    if (data.currentValue !== undefined) {
      investment.currentValue = data.currentValue;
    }
    investment.startDate = startDate;
    investment.targetDate = targetDate;
    if (data.status !== undefined) investment.status = data.status;
    if (data.description !== undefined) {
      investment.description = data.description?.trim() || null;
    }
    return this.investmentsRepo.save(investment);
  }

  async removeInvestment(id: number) {
    const investment = await this.investmentsRepo.findOne({ where: { id } });
    if (!investment) throw new NotFoundException('Investment not found');
    await this.investmentsRepo.remove(investment);
    return { deleted: true };
  }

  private validateInvestmentDates(startDate: string, targetDate?: string) {
    if (targetDate && targetDate < startDate) {
      throw new BadRequestException(
        'Expected review date cannot be before the start date',
      );
    }
  }

  async listDebts() {
    await this.debtsRepo.manager.transaction((manager) =>
      this.synchronizeMissedContributionDebtPayments(manager),
    );
    return this.debtsRepo
      .createQueryBuilder('debt')
      .leftJoinAndSelect('debt.payments', 'payment')
      .orderBy('debt.createdAt', 'DESC')
      .addOrderBy('debt.id', 'DESC')
      .addOrderBy('payment.date', 'DESC')
      .addOrderBy('payment.id', 'DESC')
      .getMany();
  }

  async createDebt(
    data: CreateDebtDto,
    createdById: number,
    createdBy: string,
  ) {
    this.validateDebtDates(data.startDate, data.dueDate ?? undefined);
    return this.debtsRepo.save(
      this.debtsRepo.create({
        ...data,
        source: data.source ?? null,
        annualInterestRate: data.annualInterestRate ?? null,
        overduePenaltyAppliedAt: null,
        dueDate: data.dueDate ?? null,
        balance: data.principalAmount,
        description: data.description?.trim() || null,
        createdById,
        createdBy,
      }),
    );
  }

  async createMissedContributionDebts(
    data: CreateMissedContributionDebtsDto,
    createdById: number,
    createdBy: string,
  ) {
    return this.debtsRepo.manager.transaction(async (manager) => {
      const debtsRepo = manager.getRepository(Debt);
      const edirName = await manager.getRepository(EdirName).findOne({
        where: { id: data.edirNameId },
      });
      if (!edirName) throw new NotFoundException('Edir not found');
      const monthlyAmount = Number(edirName.defaultContributionAmount);
      if (!Number.isFinite(monthlyAmount) || monthlyAmount <= 0) {
        throw new BadRequestException(
          'Set a default monthly contribution for this Edir in Settings first',
        );
      }
      if (edirName.name.length > 120) {
        throw new BadRequestException(
          'Edir name is too long to use as a debt counterparty',
        );
      }

      const months = [...new Set(data.months)].sort();
      const existingDebts = await debtsRepo.find({
        where: {
          source: DebtSource.MissedContribution,
          edirNameId: edirName.id,
          contributionMonth: In(months),
        },
      });
      const existingMonths = new Set(
        existingDebts.map((debt) => debt.contributionMonth),
      );
      const monthsToCreate = months.filter(
        (month) => !existingMonths.has(month),
      );

      if (monthsToCreate.length > 0) {
        await debtsRepo.save(
          monthsToCreate.map((month) =>
            debtsRepo.create({
              direction: DebtDirection.Borrowed,
              source: DebtSource.MissedContribution,
              edirNameId: edirName.id,
              contributionMonth: month,
              title: `Missed contribution - ${month}`,
              counterparty: edirName.name,
              principalAmount: monthlyAmount,
              balance: monthlyAmount,
              annualInterestRate: edirName.defaultOverduePenaltyRate,
              overduePenaltyAppliedAt: null,
              startDate: `${month}-01`,
              dueDate: null,
              description: `Monthly Edir contribution for ${month}`,
              createdById,
              createdBy,
            }),
          ),
        );
      }

      await this.synchronizeMissedContributionDebtPayments(manager);
      return {
        createdCount: monthsToCreate.length,
        skippedCount: months.length - monthsToCreate.length,
      };
    });
  }

  async updateDebt(id: number, data: UpdateDebtDto) {
    const debt = await this.debtsRepo.findOne({ where: { id } });
    if (!debt) throw new NotFoundException('Debt not found');
    const startDate = data.startDate ?? debt.startDate;
    const dueDate =
      data.dueDate === undefined ? debt.dueDate : data.dueDate || null;
    this.validateDebtDates(startDate, dueDate ?? undefined);

    if (data.title !== undefined) debt.title = data.title.trim();
    if (data.counterparty !== undefined) {
      debt.counterparty = data.counterparty.trim();
    }
    if (data.source !== undefined) debt.source = data.source;
    if (data.annualInterestRate !== undefined) {
      debt.annualInterestRate = data.annualInterestRate;
    }
    debt.startDate = startDate;
    debt.dueDate = dueDate;
    if (data.description !== undefined) {
      debt.description = data.description?.trim() || null;
    }
    return this.debtsRepo.save(debt);
  }

  async addDebtPayment(
    id: number,
    data: CreateDebtPaymentDto,
    createdById: number,
    createdBy: string,
  ) {
    return this.debtsRepo.manager.transaction(async (manager) => {
      const debtsRepo = manager.getRepository(Debt);
      const paymentsRepo = manager.getRepository(DebtPayment);
      const debt = await debtsRepo.findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!debt) throw new NotFoundException('Debt not found');

      this.applyOverduePenalty(debt, this.localDate());
      const balanceCents = Math.round(Number(debt.balance) * 100);
      const amountCents = Math.round(data.amount * 100);
      if (amountCents > balanceCents) {
        throw new BadRequestException(
          'Payment cannot exceed the remaining balance',
        );
      }

      debt.balance = (balanceCents - amountCents) / 100;
      await debtsRepo.save(debt);
      await paymentsRepo.save(
        paymentsRepo.create({
          debtId: id,
          amount: amountCents / 100,
          date: data.date,
          note: data.note?.trim() || null,
          createdById,
          createdBy,
        }),
      );

      const updatedDebt = await debtsRepo.findOne({
        where: { id },
        relations: { payments: true },
      });
      if (!updatedDebt) throw new NotFoundException('Debt not found');
      return updatedDebt;
    });
  }

  async removeDebt(id: number) {
    const debt = await this.debtsRepo.findOne({ where: { id } });
    if (!debt) throw new NotFoundException('Debt not found');
    await this.debtsRepo.remove(debt);
    return { deleted: true };
  }

  private validateDebtDates(startDate: string, dueDate?: string) {
    if (dueDate && dueDate < startDate) {
      throw new BadRequestException('Due date cannot be before the start date');
    }
  }

  private localDate() {
    const date = new Date();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }

  private applyOverduePenalty(debt: Debt, today: string) {
    const rate = Number(debt.annualInterestRate);
    if (
      debt.source !== DebtSource.MissedContribution ||
      !debt.dueDate ||
      debt.dueDate >= today ||
      debt.overduePenaltyAppliedAt ||
      !Number.isFinite(rate) ||
      rate <= 0 ||
      Number(debt.balance) <= 0
    ) {
      return;
    }

    const penaltyCents = this.calculateOverduePenaltyCents(
      debt.principalAmount,
      rate,
    );
    const balanceCents = Math.round(Number(debt.balance) * 100);
    debt.balance = (balanceCents + penaltyCents) / 100;
    debt.overduePenaltyAppliedAt = new Date();
  }

  private calculateOverduePenaltyCents(
    principalAmount: number,
    rateValue: number | null,
  ) {
    const rate = Number(rateValue);
    if (!Number.isFinite(rate) || rate <= 0) return 0;

    const principalCents = BigInt(Math.round(Number(principalAmount) * 100));
    const rateHundredths = BigInt(Math.round(rate * 100));
    return Number(
      (principalCents * rateHundredths + 5000n) / 10000n,
    );
  }

  private async synchronizeOverduePenalties(
    manager: EntityManager,
    today: string,
  ) {
    const debtsRepo = manager.getRepository(Debt);
    const edirNames = await manager.getRepository(EdirName).find();
    const penaltyRatesByEdir = new Map(
      edirNames.map(
        ({ id, defaultOverduePenaltyRate }) =>
          [id, defaultOverduePenaltyRate] as const,
      ),
    );
    const debts = await debtsRepo
      .createQueryBuilder('debt')
      .setLock('pessimistic_write')
      .where('debt.source = :source', {
        source: DebtSource.MissedContribution,
      })
      .getMany();

    const changedDebts: Debt[] = [];
    for (const debt of debts) {
      let changed = false;
      if (debt.edirNameId !== null) {
        const configuredRate =
          penaltyRatesByEdir.get(debt.edirNameId) ?? null;
        if (debt.annualInterestRate !== configuredRate) {
          if (debt.overduePenaltyAppliedAt && Number(debt.balance) > 0) {
            const previousPenaltyCents = this.calculateOverduePenaltyCents(
              debt.principalAmount,
              debt.annualInterestRate,
            );
            const configuredPenaltyCents = this.calculateOverduePenaltyCents(
              debt.principalAmount,
              configuredRate,
            );
            const balanceCents = Math.round(Number(debt.balance) * 100);
            debt.balance =
              Math.max(
                0,
                balanceCents +
                  configuredPenaltyCents -
                  previousPenaltyCents,
              ) / 100;
          }
          debt.annualInterestRate = configuredRate;
          changed = true;
        }
      }

      const penaltyWasApplied = debt.overduePenaltyAppliedAt !== null;
      this.applyOverduePenalty(debt, today);
      if (changed || (!penaltyWasApplied && debt.overduePenaltyAppliedAt)) {
        changedDebts.push(debt);
      }
    }
    if (changedDebts.length > 0) await debtsRepo.save(changedDebts);
  }

  private async synchronizeMissedContributionDebtPayments(
    manager: EntityManager,
  ) {
    const debtsRepo = manager.getRepository(Debt);
    const paymentsRepo = manager.getRepository(DebtPayment);
    const initialMissedDebts = await debtsRepo
      .createQueryBuilder('debt')
      .setLock('pessimistic_write')
      .where('debt.source = :source', {
        source: DebtSource.MissedContribution,
      })
      .getMany();
    const linkedPayments = await paymentsRepo
      .createQueryBuilder('payment')
      .setLock('pessimistic_write')
      .where('payment.edirSavingId IS NOT NULL')
      .getMany();

    const debtsById = new Map(
      initialMissedDebts.map((debt) => [debt.id, debt]),
    );
    const additionalDebtIds = [
      ...new Set(
        linkedPayments
          .map((payment) => payment.debtId)
          .filter((id) => !debtsById.has(id)),
      ),
    ];
    if (additionalDebtIds.length > 0) {
      const additionalDebts = await debtsRepo
        .createQueryBuilder('debt')
        .setLock('pessimistic_write')
        .where('debt.id IN (:...ids)', { ids: additionalDebtIds })
        .getMany();
      for (const debt of additionalDebts) debtsById.set(debt.id, debt);
    }

    const restoredDebtIds = new Set<number>();
    for (const payment of linkedPayments) {
      const debt = debtsById.get(payment.debtId);
      if (!debt) continue;
      const balanceCents = Math.round(Number(debt.balance) * 100);
      const paymentCents = Math.round(Number(payment.amount) * 100);
      debt.balance = (balanceCents + paymentCents) / 100;
      restoredDebtIds.add(debt.id);
    }
    if (restoredDebtIds.size > 0) {
      await debtsRepo.save(
        [...restoredDebtIds]
          .map((id) => debtsById.get(id))
          .filter((debt): debt is Debt => debt !== undefined),
      );
    }

    await this.synchronizeOverduePenalties(manager, this.localDate());
    const missedDebts = await debtsRepo
      .createQueryBuilder('debt')
      .setLock('pessimistic_write')
      .where('debt.source = :source', {
        source: DebtSource.MissedContribution,
      })
      .getMany();
    const edirNameIdsByName = new Map(
      (await manager.getRepository(EdirName).find()).map((edirName) => [
        edirName.name.trim().toLowerCase(),
        edirName.id,
      ]),
    );
    const savings = await manager.getRepository(OtherSaving).find();
    savings.sort((first, second) => {
      const firstDate =
        first.date ?? first.createdAt.toISOString().slice(0, 10);
      const secondDate =
        second.date ?? second.createdAt.toISOString().slice(0, 10);
      return firstDate.localeCompare(secondDate) || first.id - second.id;
    });

    const remainingByDebtId = new Map(
      missedDebts.map((debt) => [
        debt.id,
        Math.max(0, Math.round(Number(debt.balance) * 100)),
      ]),
    );
    const allocations = new Map<
      string,
      {
        debtId: number;
        saving: OtherSaving;
        amountCents: number;
        date: string;
      }
    >();

    for (const saving of savings) {
      const edirNameId = edirNameIdsByName.get(saving.name.trim().toLowerCase());
      if (edirNameId === undefined) continue;
      const date =
        (saving.date ?? saving.createdAt.toISOString().slice(0, 10)).slice(0, 10);
      const month = date.slice(0, 7);
      const year = date.slice(0, 4);
      const matchedDebts = missedDebts
        .filter(
          (debt) =>
            debt.edirNameId === edirNameId &&
            debt.contributionMonth !== null &&
            (saving.datePrecision === SavingsDatePrecision.Year
              ? debt.contributionMonth.startsWith(`${year}-`)
              : debt.contributionMonth === month),
        )
        .sort((first, second) =>
          (first.contributionMonth ?? '').localeCompare(
            second.contributionMonth ?? '',
          ),
        );
      // A yearly record is a single amount allocated across that year's debts.
      let contributionCents = Math.max(
        0,
        Math.round(Number(saving.amount) * 100),
      );

      for (const debt of matchedDebts) {
        if (contributionCents === 0) break;
        const balanceCents = remainingByDebtId.get(debt.id) ?? 0;
        const paymentCents = Math.min(contributionCents, balanceCents);
        if (paymentCents === 0) continue;

        const key = `${debt.id}:${saving.id}`;
        allocations.set(key, {
          debtId: debt.id,
          saving,
          amountCents: paymentCents,
          date,
        });
        remainingByDebtId.set(debt.id, balanceCents - paymentCents);
        contributionCents -= paymentCents;
      }
    }

    const existingPaymentsByKey = new Map<string, DebtPayment>();
    for (const payment of linkedPayments) {
      if (payment.edirSavingId !== null) {
        existingPaymentsByKey.set(
          `${payment.debtId}:${payment.edirSavingId}`,
          payment,
        );
      }
    }
    const paymentsToSave: DebtPayment[] = [];
    const paymentsToRemove: DebtPayment[] = [];
    for (const [key, payment] of existingPaymentsByKey) {
      const allocation = allocations.get(key);
      if (!allocation) {
        paymentsToRemove.push(payment);
        continue;
      }

      payment.amount = allocation.amountCents / 100;
      payment.date = allocation.date;
      payment.note = `Applied from Social Activities contribution #${allocation.saving.id}`;
      payment.createdById = allocation.saving.createdById;
      payment.createdBy = allocation.saving.createdBy;
      paymentsToSave.push(payment);
      allocations.delete(key);
    }
    if (paymentsToRemove.length > 0) {
      await paymentsRepo.remove(paymentsToRemove);
    }
    if (paymentsToSave.length > 0) {
      await paymentsRepo.save(paymentsToSave);
    }
    if (allocations.size > 0) {
      await paymentsRepo.save(
        [...allocations.values()].map((allocation) =>
          paymentsRepo.create({
            debtId: allocation.debtId,
            edirSavingId: allocation.saving.id,
            amount: allocation.amountCents / 100,
            date: allocation.date,
            note: `Applied from Social Activities contribution #${allocation.saving.id}`,
            createdById: allocation.saving.createdById,
            createdBy: allocation.saving.createdBy,
          }),
        ),
      );
    }

    const changedDebts = missedDebts.filter((debt) => {
      const remainingCents = remainingByDebtId.get(debt.id) ?? 0;
      if (Math.round(Number(debt.balance) * 100) === remainingCents) {
        return false;
      }
      debt.balance = remainingCents / 100;
      return true;
    });
    if (changedDebts.length > 0) await debtsRepo.save(changedDebts);
  }

  listOtherSavings() {
    return this.otherSavingsRepo.find({ order: { date: 'DESC', createdAt: 'DESC', id: 'DESC' } });
  }

  listEdirNames() {
    return this.edirNamesRepo.find({ order: { name: 'ASC' } });
  }

  async createEdirName(data: CreateEdirNameDto) {
    const name = data.name.trim();
    if (await this.edirNamesRepo.findOne({ where: { name } })) {
      throw new ConflictException('An Edir with this name already exists');
    }
    return this.edirNamesRepo.save(
      this.edirNamesRepo.create({
        name,
        defaultContributionAmount: data.defaultContributionAmount ?? null,
        defaultSpecialContributionAmount:
          data.defaultSpecialContributionAmount ?? null,
        defaultOverduePenaltyRate: data.defaultOverduePenaltyRate ?? null,
      }),
    );
  }

  async updateEdirName(id: number, data: UpdateEdirNameDto) {
    const name = data.name.trim();
    const duplicate = await this.edirNamesRepo.findOne({ where: { name } });
    if (duplicate && duplicate.id !== id) {
      throw new ConflictException('An Edir with this name already exists');
    }
    return this.edirNamesRepo.manager.transaction(async (manager) => {
      const edirNamesRepo = manager.getRepository(EdirName);
      const debtRepo = manager.getRepository(Debt);
      const otherSavingsRepo = manager.getRepository(OtherSaving);
      const edirName = await edirNamesRepo.findOne({ where: { id } });
      if (!edirName) throw new NotFoundException('Edir name not found');

      const previousName = edirName.name;
      edirName.name = name;
      if ('defaultContributionAmount' in data) {
        edirName.defaultContributionAmount =
          data.defaultContributionAmount ?? null;
      }
      if ('defaultSpecialContributionAmount' in data) {
        edirName.defaultSpecialContributionAmount =
          data.defaultSpecialContributionAmount ?? null;
      }
      if ('defaultOverduePenaltyRate' in data) {
        edirName.defaultOverduePenaltyRate =
          data.defaultOverduePenaltyRate ?? null;
      }
      await edirNamesRepo.save(edirName);

      if ('defaultOverduePenaltyRate' in data) {
        const debts = await debtRepo.find({
          where: {
            source: DebtSource.MissedContribution,
            edirNameId: id,
          },
          lock: { mode: 'pessimistic_write' },
        });
        for (const debt of debts) {
          if (debt.overduePenaltyAppliedAt && Number(debt.balance) > 0) {
            const previousPenaltyCents = this.calculateOverduePenaltyCents(
              debt.principalAmount,
              debt.annualInterestRate,
            );
            const updatedPenaltyCents = this.calculateOverduePenaltyCents(
              debt.principalAmount,
              edirName.defaultOverduePenaltyRate,
            );
            const balanceCents = Math.round(Number(debt.balance) * 100);
            debt.balance =
              Math.max(
                0,
                balanceCents + updatedPenaltyCents - previousPenaltyCents,
              ) / 100;
          }
          debt.annualInterestRate = edirName.defaultOverduePenaltyRate;
        }
        if (debts.length > 0) await debtRepo.save(debts);
      }
      if (previousName !== name) {
        const linkedSavings = await otherSavingsRepo.find({
          where: { name: previousName },
        });
        await otherSavingsRepo.update({ name: previousName }, { name });
        if (linkedSavings.length > 0) {
          await manager.getRepository(Transaction).update(
            { edirSavingId: In(linkedSavings.map(({ id }) => id)) },
            { category: name },
          );
        }
      }
      return edirName;
    });
  }

  async removeEdirName(id: number) {
    const edirName = await this.edirNamesRepo.findOne({ where: { id } });
    if (!edirName) throw new NotFoundException('Edir name not found');
    await this.edirNamesRepo.remove(edirName);
    return { deleted: true };
  }

  async createOtherSaving(data: CreateOtherSavingDto, createdById: number, createdBy: string) {
    return this.otherSavingsRepo.manager.transaction(async (manager) => {
      const otherSavingsRepo = manager.getRepository(OtherSaving);
      const period = this.normalizeSavingsPeriod(data.period, data.datePrecision);
      await this.assertNoOverlappingOtherSaving(
        data.name.trim(),
        period,
        undefined,
        otherSavingsRepo,
      );
      const saving = await otherSavingsRepo.save(
        otherSavingsRepo.create({
          name: data.name.trim(),
          amount: data.amount,
          specialContributionAmount: data.specialContributionAmount ?? null,
          description: data.description ?? null,
          date: period.date,
          datePrecision: period.datePrecision,
          createdById,
          createdBy,
        }),
      );
      await this.syncOtherSavingExpenseTransactions(manager, saving);
      await this.synchronizeMissedContributionDebtPayments(manager);
      return saving;
    });
  }

  async updateOtherSaving(id: number, data: UpdateOtherSavingDto) {
    return this.otherSavingsRepo.manager.transaction(async (manager) => {
      const otherSavingsRepo = manager.getRepository(OtherSaving);
      const saving = await otherSavingsRepo.findOne({ where: { id } });
      if (!saving) throw new NotFoundException('Other saving not found');
      const previousName = saving.name;
      if (data.name !== undefined) saving.name = data.name.trim();
      if (data.amount !== undefined) saving.amount = data.amount;
      if ('specialContributionAmount' in data) {
        saving.specialContributionAmount =
          data.specialContributionAmount ?? null;
      }
      if (data.description !== undefined) {
        saving.description = data.description?.trim() || null;
      }
      const datePrecision =
        data.datePrecision ?? saving.datePrecision ?? SavingsDatePrecision.Day;
      const existingDate =
        saving.date ?? saving.createdAt.toISOString().slice(0, 10);
      const period =
        data.period ?? this.savingsPeriodInput(existingDate, datePrecision);
      const normalized = this.normalizeSavingsPeriod(period, datePrecision);
      if (
        saving.name !== previousName ||
        normalized.date !== existingDate ||
        normalized.datePrecision !==
          (saving.datePrecision ?? SavingsDatePrecision.Day)
      ) {
        await this.assertNoOverlappingOtherSaving(
          saving.name,
          normalized,
          saving.id,
          otherSavingsRepo,
        );
      }
      saving.date = normalized.date;
      saving.datePrecision = normalized.datePrecision;
      const updatedSaving = await otherSavingsRepo.save(saving);
      await this.syncOtherSavingExpenseTransactions(manager, updatedSaving);
      await this.synchronizeMissedContributionDebtPayments(manager);
      return updatedSaving;
    });
  }

  private async assertNoOverlappingOtherSaving(
    name: string,
    period: { date: string; datePrecision: SavingsDatePrecision },
    excludeId?: number,
    otherSavingsRepo: Repository<OtherSaving> = this.otherSavingsRepo,
  ) {
    const currentRange = this.otherSavingPeriodRange(
      period.date,
      period.datePrecision,
    );
    const existingSavings = await otherSavingsRepo.find({ where: { name } });

    for (const existing of existingSavings) {
      if (existing.id === excludeId) continue;
      const existingRange = this.otherSavingPeriodRange(
        existing.date ?? existing.createdAt.toISOString().slice(0, 10),
        existing.datePrecision ?? SavingsDatePrecision.Day,
      );
      if (
        currentRange.start <= existingRange.end &&
        existingRange.start <= currentRange.end
      ) {
        throw new ConflictException(
          `An Edir contribution for "${name}" already overlaps this period.`,
        );
      }
    }
  }

  private async syncOtherSavingExpenseTransactions(
    manager: EntityManager,
    saving: OtherSaving,
  ) {
    const transactionsRepo = manager.getRepository(Transaction);
    const date = saving.date ?? saving.createdAt.toISOString().slice(0, 10);
    const components = [
      {
        kind: 'contribution' as const,
        amount: Number(saving.amount),
      },
      {
        kind: 'special' as const,
        amount: Number(saving.specialContributionAmount ?? 0),
      },
    ];

    for (const component of components) {
      const where = {
        edirSavingId: saving.id,
        edirContributionKind: component.kind,
      };
      const existing = await transactionsRepo.findOne({ where });
      if (component.amount <= 0) {
        if (existing) await transactionsRepo.remove(existing);
        continue;
      }

      const values = {
        ...where,
        type: TxType.Expense,
        category: saving.name,
        amount: component.amount,
        description: saving.description?.trim() || null,
        date,
        todayAt: null,
        tourId: null,
        createdById: saving.createdById,
        createdBy: saving.createdBy,
      };
      if (existing) {
        transactionsRepo.merge(existing, values);
        await transactionsRepo.save(existing);
      } else {
        await transactionsRepo.save(transactionsRepo.create(values));
      }
    }
  }

  private otherSavingPeriodRange(
    date: string,
    precision: SavingsDatePrecision,
  ) {
    const year = Number(date.slice(0, 4));
    const month = Number(date.slice(5, 7));
    if (precision === SavingsDatePrecision.Year) {
      return { start: `${year}-01-01`, end: `${year}-12-31` };
    }
    if (precision === SavingsDatePrecision.Month) {
      const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
      return {
        start: `${year}-${String(month).padStart(2, '0')}-01`,
        end: `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`,
      };
    }
    return { start: date.slice(0, 10), end: date.slice(0, 10) };
  }

  async removeOtherSaving(id: number) {
    return this.otherSavingsRepo.manager.transaction(async (manager) => {
      const otherSavingsRepo = manager.getRepository(OtherSaving);
      const saving = await otherSavingsRepo.findOne({ where: { id } });
      if (!saving) throw new NotFoundException('Other saving not found');
      await manager
        .getRepository(Transaction)
        .delete({ edirSavingId: saving.id });
      await otherSavingsRepo.remove(saving);
      await this.synchronizeMissedContributionDebtPayments(manager);
      return { deleted: true };
    });
  }

  listSavingsGoals() {
    return this.savingsRepo
      .createQueryBuilder('goal')
      .addSelect('goal.logoMimeType')
      .orderBy('goal.createdAt', 'DESC')
      .addOrderBy('goal.id', 'DESC')
      .getMany();
  }

  createSavingsGoal(
    data: CreateSavingsGoalDto,
    createdById: number,
    createdBy: string,
    logo?: { data: Buffer; mimeType: string },
  ) {
    return this.savingsRepo.save(this.savingsRepo.create({
      ...data,
      targetAmount: data.targetAmount ?? null,
      targetDate: data.targetDate ?? null,
      description: data.description ?? null,
      logo: logo?.data ?? null,
      logoMimeType: logo?.mimeType ?? null,
      currentAmount: 0,
      createdById,
      createdBy,
    }));
  }

  async updateSavingsAccount(
    id: number,
    data: UpdateSavingsAccountDto,
    logo?: { data: Buffer; mimeType: string },
  ) {
    const goal = await this.savingsRepo.findOne({ where: { id } });
    if (!goal) throw new NotFoundException('Savings account not found');
    if (data.name !== undefined) goal.name = data.name.trim();
    if (data.bankName !== undefined) goal.bankName = data.bankName?.trim() || null;
    if (data.accountNumber !== undefined) goal.accountNumber = data.accountNumber?.trim() || null;
    if (data.accountStatus !== undefined) goal.accountStatus = data.accountStatus;
    if (data.logoFit !== undefined) goal.logoFit = data.logoFit;
    if (data.logoScale !== undefined) goal.logoScale = data.logoScale;
    if (logo) {
      goal.logo = logo.data;
      goal.logoMimeType = logo.mimeType;
    }
    return this.savingsRepo.save(goal);
  }

  async getSavingsLogo(id: number) {
    const goal = await this.savingsRepo
      .createQueryBuilder('goal')
      .addSelect(['goal.logo', 'goal.logoMimeType'])
      .where('goal.id = :id', { id })
      .getOne();
    if (!goal?.logo || !goal.logoMimeType) return null;
    return { data: goal.logo, mimeType: goal.logoMimeType };
  }

  async updateSavingsGoal(id: number, data: UpdateSavingsGoalDto) {
    return this.savingsRepo.manager.transaction(async (manager) => {
      const savingsRepo = manager.getRepository(SavingsGoal);
      const goal = await savingsRepo.findOne({ where: { id } });
      if (!goal) throw new NotFoundException('Savings goal not found');

      if (data.name !== undefined) goal.name = data.name;
      if (data.targetAmount !== undefined) goal.targetAmount = data.targetAmount;
      if (data.currentAmount !== undefined) {
        const differenceCents =
          Math.round(data.currentAmount * 100) -
          Math.round(Number(goal.currentAmount) * 100);
        if (differenceCents !== 0) {
          const normalized = this.normalizeSavingsPeriod();
          await manager.getRepository(SavingsContribution).save({
            savingsGoalId: id,
            amount: differenceCents / 100,
            ...normalized,
          });
          goal.currentAmount = data.currentAmount;
        }
      }
      if (data.targetDate !== undefined) goal.targetDate = data.targetDate || null;
      if (data.description !== undefined) goal.description = data.description?.trim() || null;
      return savingsRepo.save(goal);
    });
  }

  async addSavingsContribution(
    id: number,
    amount: number,
    period: string | undefined,
    datePrecision?: SavingsDatePrecision,
  ) {
    const normalized = this.normalizeSavingsPeriod(period, datePrecision);
    return this.contributionsRepo.manager.transaction(async (manager) => {
      const savingsRepo = manager.getRepository(SavingsGoal);
      const goal = await savingsRepo.findOne({ where: { id } });
      if (!goal) throw new NotFoundException('Savings goal not found');

      await savingsRepo.increment({ id }, 'currentAmount', amount);
      await manager.getRepository(SavingsContribution).save({
        savingsGoalId: id,
        amount,
        date: normalized.date,
        datePrecision: normalized.datePrecision,
      });

      const updatedGoal = await savingsRepo.findOne({ where: { id } });
      if (!updatedGoal) throw new NotFoundException('Savings goal not found');
      return updatedGoal;
    });
  }

  async updateSavingsContributionMonth(id: number, month: string, amount: number) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || Number(month.slice(0, 4)) < 1000) {
      throw new BadRequestException('Invalid savings contribution month');
    }

    const [year, monthNumber] = month.split('-').map(Number);
    const nextMonth = new Date(Date.UTC(year, monthNumber, 1))
      .toISOString()
      .slice(0, 10);
    return this.updateSavingsContributionRange(
      id,
      `${month}-01`,
      nextMonth,
      amount,
      SavingsDatePrecision.Month,
      true,
    );
  }

  async updateSavingsContributionYear(id: number, year: string, amount: number) {
    const yearNumber = Number(year);
    if (!/^\d{4}$/.test(year) || yearNumber < 1000 || yearNumber > 9998) {
      throw new BadRequestException('Invalid savings contribution year');
    }

    return this.updateSavingsContributionRange(
      id,
      `${year}-01-01`,
      `${yearNumber + 1}-01-01`,
      amount,
      SavingsDatePrecision.Year,
    );
  }

  private async updateSavingsContributionRange(
    id: number,
    startDate: string,
    endDate: string,
    amount: number,
    emptyPeriodPrecision: SavingsDatePrecision,
    excludeYearPrecision = false,
  ) {
    return this.contributionsRepo.manager.transaction(async (manager) => {
      const savingsRepo = manager.getRepository(SavingsGoal);
      const goal = await savingsRepo.findOne({ where: { id } });
      if (!goal) throw new NotFoundException('Savings goal not found');

      const contributionsRepo = manager.getRepository(SavingsContribution);
      const contributionsQuery = contributionsRepo
        .createQueryBuilder('contribution')
        .where('contribution.savingsGoalId = :id', { id })
        .andWhere('contribution.date >= :startDate', { startDate })
        .andWhere('contribution.date < :endDate', { endDate })
        .orderBy('contribution.date', 'DESC')
        .addOrderBy('contribution.id', 'DESC');
      if (excludeYearPrecision) {
        contributionsQuery.andWhere(
          'contribution.datePrecision != :yearPrecision',
          { yearPrecision: SavingsDatePrecision.Year },
        );
      }
      const contributions = await contributionsQuery.getMany();
      const currentAmountCents = contributions.reduce(
        (total, contribution) =>
          total + Math.round(Number(contribution.amount) * 100),
        0,
      );
      const differenceCents = Math.round(amount * 100) - currentAmountCents;
      const updatedCurrentAmount =
        Math.round(Number(goal.currentAmount) * 100) + differenceCents;
      if (updatedCurrentAmount < 0) {
        throw new BadRequestException(
          'The updated contribution would make the savings balance negative',
        );
      }
      if (differenceCents !== 0) {
        await contributionsRepo.save(
          contributionsRepo.create({
            savingsGoalId: id,
            amount: differenceCents / 100,
            date: startDate,
            datePrecision: emptyPeriodPrecision,
          }),
        );
      }
      goal.currentAmount = updatedCurrentAmount / 100;
      return savingsRepo.save(goal);
    });
  }

  async savingsAnalysis() {
    const rows = await this.contributionsRepo
      .createQueryBuilder('contribution')
      .select('contribution.savingsGoalId', 'accountId')
      .addSelect("DATE_FORMAT(contribution.date, '%Y-%m')", 'month')
      .addSelect('contribution.datePrecision', 'datePrecision')
      .addSelect('SUM(contribution.amount)', 'amount')
      .groupBy('contribution.savingsGoalId')
      .addGroupBy('month')
      .addGroupBy('contribution.datePrecision')
      .orderBy('month', 'ASC')
      .getRawMany<{ accountId: string; month: string; datePrecision: SavingsDatePrecision; amount: string }>();

    return rows.map(({ accountId, month, datePrecision, amount }) => ({
      accountId: Number(accountId),
      month,
      datePrecision,
      amount: Number(amount),
    }));
  }

  private normalizeSavingsPeriod(
    period?: string,
    datePrecision?: SavingsDatePrecision,
  ): { date: string; datePrecision: SavingsDatePrecision } {
    if (period === undefined && datePrecision === undefined) {
      return {
        date: new Date().toISOString().slice(0, 10),
        datePrecision: SavingsDatePrecision.Day,
      };
    }
    const precision = datePrecision ?? SavingsDatePrecision.Day;
    if (!period) {
      throw new BadRequestException('Choose a period and its precision.');
    }

    if (precision === SavingsDatePrecision.Day) {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(period);
      if (!match) throw new BadRequestException('Enter a valid savings date.');
      const [, year, month, day] = match;
      const parsed = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
      if (
        Number(year) < 1000
        || Number(year) > 9998
        || parsed.toISOString().slice(0, 10) !== period
      ) {
        throw new BadRequestException('Enter a valid savings date.');
      }
      return { date: period, datePrecision: precision };
    }

    if (precision === SavingsDatePrecision.Month) {
      const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(period);
      if (!match || Number(match[1]) < 1000 || Number(match[1]) > 9998) {
        throw new BadRequestException('Enter a valid savings month.');
      }
      return { date: `${period}-01`, datePrecision: precision };
    }

    if (precision === SavingsDatePrecision.Year) {
      if (!/^\d{4}$/.test(period) || Number(period) < 1000 || Number(period) > 9998) {
        throw new BadRequestException('Enter a valid savings year.');
      }
      return { date: `${period}-01-01`, datePrecision: precision };
    }

    throw new BadRequestException('Choose a valid savings period.');
  }

  private savingsPeriodInput(date: string, datePrecision: SavingsDatePrecision) {
    if (datePrecision === SavingsDatePrecision.Year) return date.slice(0, 4);
    if (datePrecision === SavingsDatePrecision.Month) return date.slice(0, 7);
    return date.slice(0, 10);
  }

  async createTransaction(data: CreateTransactionDto, createdById: number, createdBy: string) {
    this.validateTransactionAmount(data.type, data.amount);
    const todayAt = data.todayAt?.trim() || null;
    this.validateTransactionTodayAt(data.type, todayAt ?? undefined);
    return this.repo.manager.transaction(async (manager) => {
      const repo = manager.getRepository(Transaction);
      const transaction = await repo.save(
        repo.create({ ...data, todayAt, createdById, createdBy }),
      );
      if (data.type === TxType.Expense) {
        await repo.update(
          { type: TxType.Expense, date: data.date },
          { todayAt },
        );
      }
      return transaction;
    });
  }

  async updateTransaction(id: number, data: UpdateTransactionDto) {
    return this.repo.manager.transaction(async (manager) => {
      const repo = manager.getRepository(Transaction);
      const transaction = await repo.findOne({ where: { id } });
      if (!transaction) throw new NotFoundException('Not found');
      if (transaction.edirSavingId !== null) {
        throw new BadRequestException(
          'Edit Edir expenses from Social activities.',
        );
      }

      const type = data.type ?? transaction.type;
      const todayAt = data.todayAt === undefined
        ? transaction.todayAt
        : data.todayAt?.trim() || null;
      this.validateTransactionAmount(type, data.amount ?? transaction.amount);
      this.validateTransactionTodayAt(type, todayAt ?? undefined);

      const updated = await repo.save(
        repo.merge(transaction, {
          ...data,
          ...(data.todayAt !== undefined ? { todayAt } : {}),
        }),
      );
      if (type === TxType.Expense) {
        await repo.update(
          { type: TxType.Expense, date: updated.date },
          { todayAt },
        );
      }
      return updated;
    });
  }

  async remove(id: number) {
    const transaction = await this.repo.findOne({ where: { id } });
    if (!transaction) throw new NotFoundException('Not found');
    if (transaction.edirSavingId !== null) {
      throw new BadRequestException(
        'Delete Edir expenses from Social activities.',
      );
    }
    return super.remove(id);
  }

  private validateTransactionAmount(type: TxType, amount: number) {
    if (type === TxType.Income && amount === 0) {
      throw new BadRequestException('Income amount must be greater than zero');
    }
  }

  private validateTransactionTodayAt(type: TxType, todayAt?: string) {
    if (type === TxType.Expense && !todayAt) {
      throw new BadRequestException('Today at is required for expenses');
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
    const [totals, monthlyRaw, incomeByCategory] = await Promise.all([
      this.repo
        .createQueryBuilder('t')
        .select('t.type', 'type')
        .addSelect('SUM(t.amount)', 'total')
        .groupBy('t.type')
        .getRawMany(),
      this.repo
        .createQueryBuilder('t')
        .select("DATE_FORMAT(t.date, '%Y-%m')", 'month')
        .addSelect('t.type', 'type')
        .addSelect('SUM(t.amount)', 'total')
        .groupBy('month')
        .addGroupBy('t.type')
        .orderBy('month', 'DESC')
        .limit(24)
        .getRawMany(),
      this.repo
        .createQueryBuilder('t')
        .select('t.category', 'category')
        .addSelect('SUM(t.amount)', 'total')
        .where('t.type = :type', { type: 'income' })
        .groupBy('t.category')
        .orderBy('total', 'DESC')
        .getRawMany(),
    ]);
    const sum = (type: string) => Number(totals.find((r) => r.type === type)?.total ?? 0);

    const byMonth = new Map<string, { month: string; income: number; expense: number }>();
    for (const r of monthlyRaw) {
      const row = byMonth.get(r.month) ?? { month: r.month, income: 0, expense: 0 };
      row[r.type as 'income' | 'expense'] = Number(r.total);
      byMonth.set(r.month, row);
    }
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

  @Get('business-initiatives')
  businessInitiatives() {
    return this.svc.listBusinessInitiatives();
  }

  @Post('business-initiatives') @Roles(Role.Admin, Role.Operator)
  createBusinessInitiative(
    @Body() dto: CreateBusinessInitiativeDto,
    @Req() req: any,
  ) {
    return this.svc.createBusinessInitiative(dto, req.user.id, req.user.name);
  }

  @Patch('business-initiatives/:id') @Roles(Role.Admin, Role.Operator)
  updateBusinessInitiative(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBusinessInitiativeDto,
  ) {
    return this.svc.updateBusinessInitiative(id, dto);
  }

  @Delete('business-initiatives/:id') @Roles(Role.Admin)
  removeBusinessInitiative(@Param('id', ParseIntPipe) id: number) {
    return this.svc.removeBusinessInitiative(id);
  }

  @Get('investments') investments() { return this.svc.listInvestments(); }

  @Post('investments') @Roles(Role.Admin, Role.Operator)
  createInvestment(@Body() dto: CreateInvestmentDto, @Req() req: any) {
    return this.svc.createInvestment(dto, req.user.id, req.user.name);
  }

  @Patch('investments/:id') @Roles(Role.Admin, Role.Operator)
  updateInvestment(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateInvestmentDto,
  ) {
    return this.svc.updateInvestment(id, dto);
  }

  @Delete('investments/:id') @Roles(Role.Admin)
  removeInvestment(@Param('id', ParseIntPipe) id: number) {
    return this.svc.removeInvestment(id);
  }

  @Get('debts') debts() { return this.svc.listDebts(); }

  @Post('debts') @Roles(Role.Admin, Role.Operator)
  createDebt(@Body() dto: CreateDebtDto, @Req() req: any) {
    return this.svc.createDebt(dto, req.user.id, req.user.name);
  }

  @Post('debts/missed-contributions') @Roles(Role.Admin, Role.Operator)
  createMissedContributionDebts(
    @Body() dto: CreateMissedContributionDebtsDto,
    @Req() req: any,
  ) {
    return this.svc.createMissedContributionDebts(
      dto,
      req.user.id,
      req.user.name,
    );
  }

  @Patch('debts/:id') @Roles(Role.Admin, Role.Operator)
  updateDebt(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDebtDto,
  ) {
    return this.svc.updateDebt(id, dto);
  }

  @Post('debts/:id/payments') @Roles(Role.Admin, Role.Operator)
  addDebtPayment(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateDebtPaymentDto,
    @Req() req: any,
  ) {
    return this.svc.addDebtPayment(id, dto, req.user.id, req.user.name);
  }

  @Delete('debts/:id') @Roles(Role.Admin)
  removeDebt(@Param('id', ParseIntPipe) id: number) {
    return this.svc.removeDebt(id);
  }

  @Get('savings/other') listOtherSavings() { return this.svc.listOtherSavings(); }

  @Get('savings/edir-names') listEdirNames() { return this.svc.listEdirNames(); }

  @Post('savings/edir-names') @Roles(Role.Admin, Role.Operator)
  createEdirName(@Body() dto: CreateEdirNameDto) {
    return this.svc.createEdirName(dto);
  }

  @Patch('savings/edir-names/:id') @Roles(Role.Admin, Role.Operator)
  updateEdirName(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateEdirNameDto,
  ) {
    return this.svc.updateEdirName(id, dto);
  }

  @Delete('savings/edir-names/:id') @Roles(Role.Admin)
  removeEdirName(@Param('id', ParseIntPipe) id: number) {
    return this.svc.removeEdirName(id);
  }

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

  @Get('savings/analysis') savingsAnalysis() { return this.svc.savingsAnalysis(); }

  @Get('savings/:id/logo')
  async getSavingsLogo(@Param('id', ParseIntPipe) id: number, @Res() res: Response) {
    const logo = await this.svc.getSavingsLogo(id);
    if (!logo) return res.status(404).send();
    return res.set({ 'Content-Type': logo.mimeType, 'Cache-Control': 'private, no-store' }).send(logo.data);
  }

  @Post('savings') @Roles(Role.Admin, Role.Operator)
  @UseInterceptors(FileInterceptor('logo', { limits: { fileSize: 2 * 1024 * 1024 } }))
  createSavingsGoal(
    @Body() dto: CreateSavingsGoalDto,
    @Req() req: any,
    @UploadedFile() file?: { buffer: Buffer },
  ) {
    const logo = file
      ? { data: file.buffer, mimeType: getImageMimeType(file.buffer) }
      : undefined;
    return this.svc.createSavingsGoal(dto, req.user.id, req.user.name, logo);
  }

  @Patch('savings/:id') @Roles(Role.Admin, Role.Operator)
  @UseInterceptors(FileInterceptor('logo', { limits: { fileSize: 2 * 1024 * 1024 } }))
  updateSavingsAccount(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSavingsAccountDto,
    @UploadedFile() file?: { buffer: Buffer },
  ) {
    const logo = file
      ? { data: file.buffer, mimeType: getImageMimeType(file.buffer) }
      : undefined;
    return this.svc.updateSavingsAccount(id, dto, logo);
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
    return this.svc.addSavingsContribution(
      id,
      dto.amount,
      dto.period ?? dto.date,
      dto.datePrecision,
    );
  }

  @Patch('savings/:id/contributions/:month') @Roles(Role.Admin, Role.Operator)
  updateSavingsContributionMonth(
    @Param('id', ParseIntPipe) id: number,
    @Param('month') month: string,
    @Body() dto: UpdateSavingsContributionMonthDto,
  ) {
    return this.svc.updateSavingsContributionMonth(id, month, dto.amount);
  }

  @Patch('savings/:id/contributions/year/:year') @Roles(Role.Admin, Role.Operator)
  updateSavingsContributionYear(
    @Param('id', ParseIntPipe) id: number,
    @Param('year') year: string,
    @Body() dto: UpdateSavingsContributionMonthDto,
  ) {
    return this.svc.updateSavingsContributionYear(id, year, dto.amount);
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
  imports: [TypeOrmModule.forFeature([Transaction, SavingsGoal, OtherSaving, EdirName, SavingsContribution, Debt, DebtPayment, InvestmentInitiative, BusinessInitiative])],
  controllers: [FinanceController],
  providers: [FinanceService],
})
export class FinanceModule {}
