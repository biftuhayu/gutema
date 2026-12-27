import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AddSavingsAccountDialog,
  AddSavingsDialog,
  CreateSavingsPlanDialog,
  SavingsPeriodFields,
} from "@/components/savings/AddSavingsForm";
import { ActionForm } from "@/components/common/ActionForm";
import {
  DeleteButton,
  EditButton,
} from "@/components/common/Buttons";
import { CurrentPasswordField } from "@/components/common/CurrentPasswordField";
import { CurrencyInput } from "@/components/common/CurrencyInput";
import { DebtManagementSection } from "@/components/finance/DebtManagementSection";
import { ExpenseSectionTabs } from "@/components/finance/ExpenseSectionTabs";
import { ExpenseActivityCharts } from "@/components/finance/ExpenseActivityCharts";
import { ExpenseDateFilter } from "@/components/finance/ExpenseDateFilter";
import { ExpenseQuickEntryDialog } from "@/components/finance/ExpenseQuickEntryDialog";
import { expenseCategories } from "@/components/finance/expenseCategories";
import { FinanceSectionNav } from "@/components/finance/FinanceSectionNav";
import { FinanceSectionViews } from "@/components/finance/FinanceSectionViews";
import { IncomeEntryDialog } from "@/components/finance/IncomeEntryDialog";
import { IncomeTabs } from "@/components/finance/IncomeTabs";
import { GraphExpandButton } from "@/components/common/GraphExpandButton";
import { DataExportMenu } from "@/components/common/DataExportMenu";
import { InvestmentSection } from "@/components/finance/InvestmentSection";
import { InvestmentManagementSection } from "@/components/finance/InvestmentManagementSection";
import { BusinessSection } from "@/components/finance/BusinessSection";
import { SavingsAnalysis } from "@/components/savings/SavingsAnalysis";
import { SavingsAccountLogo } from "@/components/savings/SavingsAccountLogo";
import { SavingsAccountLogoPicker } from "@/components/savings/SavingsAccountLogoPicker";
import { SavingsTabs } from "@/components/savings/SavingsTabs";
import { SavingsGoalSelector } from "@/components/savings/SavingsGoalSelector";
import { SocialActivitiesSection } from "@/components/tours/SocialActivitiesSection";
import { FinanceQuoteCard } from "@/components/finance/FinanceQuoteCard";
import { api, getMe, money } from "@/lib/api";
import type {
  Debt,
  BusinessInitiative,
  EdirName,
  Investment,
  InvestmentAssetRecord,
  InvestmentManagementType,
  InvestmentManagementUser,
  InvestmentProjectRecord,
  InvestmentReportRecord,
  InvestmentRiskRecord,
  InvestmentReturnRecord,
  InvestmentTransactionRecord,
  InvestorProfile,
  ManagedInvestment,
  OtherSaving,
  ProjectExpenseRecord,
  ProjectRevenueRecord,
  SavingsContributionMonth,
  SavingsGoal,
  Summary,
  Transaction,
} from "@app/types";
import {
  addSavingsContribution,
  deleteSavingsGoal,
  deleteTransaction,
  updateSavingsAccount,
  updateSavingsGoal,
  updateTransaction,
} from "../actions";

type FinanceSection =
  | "finance-overview"
  | "income"
  | "expense"
  | "saving"
  | "social-activities"
  | "investment"
  | "debt"
  | "business";

type SearchParams = Promise<{
  date?: string;
  month?: string;
  q?: string;
  section?: string | string[];
}>;

const FINANCE_SECTIONS: FinanceSection[] = [
  "finance-overview",
  "income",
  "expense",
  "saving",
  "social-activities",
  "investment",
  "debt",
  "business",
];

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function localDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function validDate(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00`);
  return !Number.isNaN(date.getTime()) && localDate(date) === value;
}

function validMonth(value?: string) {
  return (
    !!value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && validDate(`${value}-01`)
  );
}

function shiftMonth(value: string, offset: number) {
  const [year, month] = value.split("-").map(Number);
  return localDate(new Date(year, month - 1 + offset, 1)).slice(0, 7);
}

function ordinalRank(rank: number) {
  const remainder100 = rank % 100;
  if (remainder100 >= 11 && remainder100 <= 13) return "th";
  switch (rank % 10) {
    case 1:
      return "st";
    case 2:
      return "nd";
    case 3:
      return "rd";
    default:
      return "th";
  }
}

function dateLabel(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return `${WEEKDAYS[date.getUTCDay()]}, ${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
}

export default async function FinancePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const today = localDate();
  const selectedDate = validDate(params.date) ? params.date! : today;
  const expenseSearchQuery = (params.q ?? "").trim().slice(0, 100);
  const requestedSection = Array.isArray(params.section)
    ? params.section[0]
    : params.section;
  const activeSection = FINANCE_SECTIONS.find((section) => section === requestedSection)
    ?? "finance-overview";
  const shouldLoad = (...sections: FinanceSection[]) => sections.includes(activeSection);
  const listForSection = <T,>(include: boolean, path: string) =>
    include ? api<T[]>(path) : Promise.resolve<T[]>([]);
  const selectedMonth = validMonth(params.month)
    ? params.month!
    : selectedDate.slice(0, 7);
  const monthStart = `${selectedMonth}-01`;
  const monthEnd = localDate(
    new Date(
      Number(selectedMonth.slice(0, 4)),
      Number(selectedMonth.slice(5, 7)),
      0,
    ),
  );
  const monthLabel = new Intl.DateTimeFormat("en", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${monthStart}T12:00:00`));
  const previousMonth = shiftMonth(selectedMonth, -1);
  const nextMonth = shiftMonth(selectedMonth, 1);
  const emptySummary: Summary = {
    income: 0,
    expense: 0,
    balance: 0,
    monthly: [],
    incomeByCategory: [],
  };
  const mePromise = getMe();
  const me = await mePromise;
  if (me.role !== "admin") redirect("/dashboard");
  const investmentUsersPromise = mePromise.then(({ role }) =>
    activeSection === "investment" && (role === "admin" || role === "operator")
      ? api<InvestmentManagementUser[]>("/investment-management/users")
      : ([] as InvestmentManagementUser[]),
  );
  const allExpensesPromise = activeSection === "expense" && expenseSearchQuery
    ? api<Transaction[]>("/finance/transactions?type=expense")
    : null;
  const [
    ,
    summary,
    dailyExpenses,
    monthlyExpenses,
    incomes,
    savingsGoals,
    savingsContributions,
    otherSavings,
    edirNames,
    debts,
    investments,
    businessInitiatives,
    investmentTypes,
    investmentUsers,
    investorProfiles,
    investmentProjects,
    managedInvestments,
    investmentTransactions,
    projectExpenses,
    projectRevenues,
    investmentAssets,
    investmentReturns,
    investmentRisks,
    investmentReports,
  ] = await Promise.all([
    mePromise,
    shouldLoad("finance-overview", "expense", "income")
      ? api<Summary>("/finance/summary")
      : Promise.resolve(emptySummary),
    listForSection<Transaction>(shouldLoad("finance-overview", "expense"),
      `/finance/transactions?type=expense&from=${selectedDate}&to=${selectedDate}`,
    ),
    listForSection<Transaction>(shouldLoad("finance-overview", "expense", "social-activities"),
      `/finance/transactions?type=expense&from=${monthStart}&to=${monthEnd}`,
    ),
    listForSection<Transaction>(shouldLoad("finance-overview", "income"),
      "/finance/transactions?type=income",
    ),
    listForSection<SavingsGoal>(shouldLoad("saving"), "/finance/savings"),
    listForSection<SavingsContributionMonth>(shouldLoad("finance-overview", "saving"),
      "/finance/savings/analysis",
    ),
    listForSection<OtherSaving>(shouldLoad("saving", "social-activities"),
      "/finance/savings/other",
    ),
    listForSection<EdirName>(shouldLoad("saving", "social-activities", "debt"),
      "/finance/savings/edir-names",
    ),
    listForSection<Debt>(shouldLoad("social-activities", "debt"), "/finance/debts"),
    listForSection<Investment>(shouldLoad("investment"), "/finance/investments"),
    listForSection<BusinessInitiative>(shouldLoad("business"), "/finance/business-initiatives"),
    listForSection<InvestmentManagementType>(shouldLoad("investment"),
      "/investment-management/types",
    ),
    investmentUsersPromise,
    listForSection<InvestorProfile>(shouldLoad("investment"), "/investment-management/investors"),
    listForSection<InvestmentProjectRecord>(shouldLoad("investment"),
      "/investment-management/projects",
    ),
    listForSection<ManagedInvestment>(shouldLoad("investment"),
      "/investment-management/investments",
    ),
    listForSection<InvestmentTransactionRecord>(shouldLoad("investment"),
      "/investment-management/transactions",
    ),
    listForSection<ProjectExpenseRecord>(shouldLoad("investment"),
      "/investment-management/projects/expenses",
    ),
    listForSection<ProjectRevenueRecord>(shouldLoad("investment"),
      "/investment-management/projects/revenues",
    ),
    listForSection<InvestmentAssetRecord>(shouldLoad("investment"),
      "/investment-management/projects/assets",
    ),
    listForSection<InvestmentReturnRecord>(shouldLoad("investment"),
      "/investment-management/returns",
    ),
    listForSection<InvestmentRiskRecord>(shouldLoad("investment"),
      "/investment-management/projects/risks",
    ),
    listForSection<InvestmentReportRecord>(shouldLoad("investment"),
      "/investment-management/reports",
    ),
  ]);
  const expensesToSearch = allExpensesPromise
    ? await allExpensesPromise
    : dailyExpenses;
  const canManageInvestments = me.role === "admin" || me.role === "operator";
  const totalSaved = savingsGoals.reduce(
    (total, goal) => total + Number(goal.currentAmount),
    0,
  );
  const totalOtherSaved = otherSavings.reduce(
    (total, saving) =>
      total +
      Number(saving.amount) +
      Number(saving.specialContributionAmount ?? 0),
    0,
  );
  const totalAllSavings = totalSaved + totalOtherSaved;
  const monthlySavingsByGoal = new Map<number, number>();
  for (const contribution of savingsContributions) {
    if (
      contribution.month !== selectedMonth ||
      contribution.datePrecision === "year"
    ) {
      continue;
    }
    monthlySavingsByGoal.set(
      contribution.accountId,
      (monthlySavingsByGoal.get(contribution.accountId) ?? 0) +
        Number(contribution.amount),
    );
  }
  const savingsGoalsWithTargets = savingsGoals.filter(
    (goal) => Number(goal.targetAmount ?? 0) > 0,
  );
  const totalSavedTowardGoals = savingsGoalsWithTargets.reduce(
    (total, goal) => total + Number(goal.currentAmount),
    0,
  );
  const totalSavingsTarget = savingsGoalsWithTargets.reduce(
    (total, goal) => total + Number(goal.targetAmount),
    0,
  );
  const completedSavingsGoals = savingsGoalsWithTargets.filter(
    (goal) => Number(goal.currentAmount) >= Number(goal.targetAmount),
  ).length;
  const totalSavingsRemaining = savingsGoals.reduce(
    (total, goal) =>
      total +
      Math.max(0, Number(goal.targetAmount ?? 0) - Number(goal.currentAmount)),
    0,
  );
  const savingsPercentage = totalSavingsTarget
    ? Math.round((totalSavedTowardGoals / totalSavingsTarget) * 100)
    : 0;
  const savingsProgress = Math.min(100, savingsPercentage);
  const incomesByCategory = incomes.reduce<Record<string, Transaction[]>>(
    (groups, income) => {
      (groups[income.category] ??= []).push(income);
      return groups;
    },
    {},
  );
  const firstIncomeDate = incomes.reduce<string | null>(
    (firstDate, income) =>
      firstDate === null || income.date < firstDate ? income.date : firstDate,
    null,
  );
  const firstIncomeDay = firstIncomeDate
    ? Date.UTC(
        Number(firstIncomeDate.slice(0, 4)),
        Number(firstIncomeDate.slice(5, 7)) - 1,
        Number(firstIncomeDate.slice(8, 10)),
      )
    : null;
  const todayDay = Date.UTC(
    Number(today.slice(0, 4)),
    Number(today.slice(5, 7)) - 1,
    Number(today.slice(8, 10)),
  );
  const incomeCalendarDays =
    firstIncomeDay === null
      ? 0
      : Math.max(1, Math.floor((todayDay - firstIncomeDay) / 86_400_000) + 1);
  const averageDailyIncome = incomeCalendarDays
    ? Number(summary.income) / incomeCalendarDays
    : 0;
  const firstIncomeMonth = firstIncomeDate
    ? Number(firstIncomeDate.slice(0, 4)) * 12 +
      Number(firstIncomeDate.slice(5, 7)) -
      1
    : null;
  const currentMonth =
    Number(today.slice(0, 4)) * 12 + Number(today.slice(5, 7)) - 1;
  const incomeCalendarMonths =
    firstIncomeMonth === null
      ? 0
      : Math.max(1, currentMonth - firstIncomeMonth + 1);
  const averageMonthlyIncome = incomeCalendarMonths
    ? Number(summary.income) / incomeCalendarMonths
    : 0;
  const firstIncomeYear = firstIncomeDate
    ? Number(firstIncomeDate.slice(0, 4))
    : null;
  const currentYear = Number(today.slice(0, 4));
  const incomeCalendarYears =
    firstIncomeYear === null
      ? 0
      : Math.max(1, currentYear - firstIncomeYear + 1);
  const averageAnnualIncome = incomeCalendarYears
    ? Number(summary.income) / incomeCalendarYears
    : 0;
  const dayTotal = dailyExpenses.reduce(
    (total, expense) => total + Number(expense.amount),
    0,
  );
  const monthTotal = monthlyExpenses.reduce(
    (total, expense) => total + Number(expense.amount),
    0,
  );
  const monthIncome = incomes.reduce(
    (total, income) =>
      income.date >= monthStart && income.date <= monthEnd
        ? total + Number(income.amount)
        : total,
    0,
  );
  const savingsContributionsForMonth = savingsContributions.filter(
    (contribution) =>
      contribution.month === selectedMonth &&
      contribution.datePrecision !== "year",
  );
  const monthSavings = savingsContributionsForMonth.reduce(
    (total, contribution) =>
      total + Number(contribution.amount),
    0,
  );
  const percentageOfMonthlyIncome = (amount: number) =>
    monthIncome > 0 ? `${((amount / monthIncome) * 100).toFixed(1)}%` : null;
  const availableBalance = monthIncome - monthTotal - monthSavings;
  const spentToday = selectedDate === today ? dayTotal : 0;
  const spentTodayCount = selectedDate === today ? dailyExpenses.length : 0;
  const expensePercentage = percentageOfMonthlyIncome(monthTotal);
  const balancePercentage = percentageOfMonthlyIncome(availableBalance);
  const savingsIncomePercentage = percentageOfMonthlyIncome(monthSavings);
  const todayPercentage = percentageOfMonthlyIncome(spentToday);
  const daysWithExpenses = new Set(
    monthlyExpenses.map((expense) => expense.date),
  ).size;
  const expensesByCategory = monthlyExpenses.reduce<
    Record<string, { total: number; count: number }>
  >((groups, expense) => {
    const category = (groups[expense.category] ??= { total: 0, count: 0 });
    category.total += Number(expense.amount);
    category.count += 1;
    return groups;
  }, {});
  let expenseCategoryOffset = 0;
  const expenseCategorySlices = Object.entries(expensesByCategory)
    .sort(([, categoryA], [, categoryB]) => categoryB.total - categoryA.total)
    .map(([category, metrics], index) => {
      const start = expenseCategoryOffset;
      expenseCategoryOffset += monthTotal
        ? (metrics.total / monthTotal) * 100
        : 0;
      return {
        category,
        ...metrics,
        share: monthTotal ? (metrics.total / monthTotal) * 100 : 0,
        color: `var(--chart-category-${(index % 8) + 1})`,
        start,
        end: expenseCategoryOffset,
      };
    });
  const expensesByDay = new Map<
    string,
    { total: number; todayAt: string; todayAtAmount: number }
  >();
  for (const expense of monthlyExpenses) {
    const day = expensesByDay.get(expense.date) ?? {
      total: 0,
      todayAt: "",
      todayAtAmount: Number.NEGATIVE_INFINITY,
    };
    const amount = Number(expense.amount);
    day.total += amount;
    const todayAt = expense.todayAt?.trim() || "";
    if (todayAt && amount > day.todayAtAmount) {
      day.todayAt = todayAt;
      day.todayAtAmount = amount;
    }
    expensesByDay.set(expense.date, day);
  }
  const todayAtDailyMetrics = new Map<
    string,
    { key: string; label: string; days: number; total: number }
  >();
  for (const day of expensesByDay.values()) {
    const label = day.todayAt || "Not recorded";
    const key = day.todayAt ? day.todayAt.toLowerCase() : "__not_recorded__";
    const metrics = todayAtDailyMetrics.get(key);
    if (metrics) {
      metrics.days += 1;
      metrics.total += day.total;
    } else {
      todayAtDailyMetrics.set(key, {
        key,
        label,
        days: 1,
        total: day.total,
      });
    }
  }
  const todayAtAnalysis = [...todayAtDailyMetrics.values()]
    .sort(
      (metricsA, metricsB) =>
        metricsB.days - metricsA.days || metricsB.total - metricsA.total,
    )
    .map((metrics) => ({
      ...metrics,
      share: daysWithExpenses
        ? (metrics.days / daysWithExpenses) * 100
        : 0,
    }));
  const matchingDailyExpenses = expenseSearchQuery
    ? expensesToSearch.filter((expense) => {
        const category =
          expenseCategories.find(({ value }) => value === expense.category)
            ?.label ?? expense.category;
        const searchableText = [
          category,
          expense.category,
          expense.description,
          expense.todayAt,
          expense.amount,
        ]
          .filter((value) => value !== null && value !== undefined)
          .join(" ")
          .toLocaleLowerCase();
        return searchableText.includes(expenseSearchQuery.toLocaleLowerCase());
      })
    : dailyExpenses;
  const sortedDailyExpenses = [...dailyExpenses].sort(
    (expenseA, expenseB) => Number(expenseB.amount) - Number(expenseA.amount),
  );
  const sortedExpenseResults = [...matchingDailyExpenses].sort(
    (expenseA, expenseB) =>
      (expenseSearchQuery
        ? expenseB.date.localeCompare(expenseA.date)
        : 0) || Number(expenseB.amount) - Number(expenseA.amount),
  );
  const todayAtDefaultValue =
    sortedDailyExpenses.find((expense) => Boolean(expense.todayAt?.trim()))
      ?.todayAt?.trim() ?? "";
  const daysInMonth = Number(monthEnd.slice(-2));
  const firstWeekday = new Date(`${monthStart}T12:00:00`).getDay();
  const calendarOffsetDays = Array.from(
    { length: firstWeekday },
    (_, index) => index,
  );
  const daysWithoutExpenses = daysInMonth - daysWithExpenses;
  const dailyTrend = Array.from({ length: daysInMonth }, (_, index) => ({
    date: `${monthStart.slice(0, 7)}-${String(index + 1).padStart(2, "0")}`,
    total: 0,
    count: 0,
  }));
  for (const expense of monthlyExpenses) {
    const dayIndex = Number(expense.date.slice(-2)) - 1;
    if (dayIndex >= 0 && dayIndex < dailyTrend.length) {
      dailyTrend[dayIndex].total += Number(expense.amount);
      dailyTrend[dayIndex].count += 1;
    }
  }
  const chartMax = Math.max(1, ...dailyTrend.map((day) => day.total));
  const chart = {
    width: 720,
    height: 240,
    left: 64,
    right: 12,
    top: 16,
    bottom: 36,
  };
  const plotWidth = chart.width - chart.left - chart.right;
  const plotHeight = chart.height - chart.top - chart.bottom;
  const barSlot = plotWidth / daysInMonth;
  const barWidth = Math.min(22, barSlot * 0.68);
  const monthAveragePerDay = monthTotal / daysInMonth;
  const formatChartAmount = (amount: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "ETB",
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(amount);
  const monthlyIncome = [...summary.monthly].reverse();
  const incomeChart = {
    width: 720,
    height: 260,
    left: 64,
    right: 20,
    top: 24,
    bottom: 42,
  };
  const incomePlotWidth =
    incomeChart.width - incomeChart.left - incomeChart.right;
  const incomePlotHeight =
    incomeChart.height - incomeChart.top - incomeChart.bottom;
  const incomeChartMax = Math.max(
    1,
    ...monthlyIncome.map(({ income }) => income),
  );
  const incomePoints = monthlyIncome.map(({ month, income }, index) => ({
    month,
    income,
    x:
      incomeChart.left +
      (monthlyIncome.length > 1
        ? (index * incomePlotWidth) / (monthlyIncome.length - 1)
        : incomePlotWidth / 2),
    y:
      incomeChart.top +
      incomePlotHeight -
      (income / incomeChartMax) * incomePlotHeight,
  }));
  const incomeLine = incomePoints
    .map(({ x, y }, index) => `${index === 0 ? "M" : "L"} ${x} ${y}`)
    .join(" ");
  const incomeCategoryMax = Math.max(
    1,
    ...summary.incomeByCategory.map(({ total }) => total),
  );
  const incomeCategoryTotal = summary.incomeByCategory.reduce(
    (total, category) => total + category.total,
    0,
  );
  let incomeCategoryOffset = 0;
  const incomeCategorySlices = summary.incomeByCategory
    .filter(({ total }) => total > 0)
    .map(({ category, total }, index) => {
      const start = incomeCategoryOffset;
      incomeCategoryOffset += (total / incomeCategoryTotal) * 100;
      return {
        category,
        total,
        share: (total / incomeCategoryTotal) * 100,
        color: `var(--chart-category-${(index % 8) + 1})`,
        start,
        end: incomeCategoryOffset,
      };
    });
  const incomeCategoryDonut = `conic-gradient(${incomeCategorySlices
    .map(({ color, start, end }) => `${color} ${start}% ${end}%`)
    .join(", ")})`;
  const financeExportSections = [
    {
      title: "Financial overview",
      columns: ["Metric", "Amount"],
      rows: [
        [`Income in ${selectedMonth}`, monthIncome],
        [`Expenses in ${selectedMonth}`, monthTotal],
        ["Monthly savings", monthSavings],
        ["Available balance", availableBalance],
        [`Spent today (${selectedDate})`, spentToday],
      ],
    },
  ];

  return (
    <div className="finance-layout">
      <FinanceSectionNav activeSection={activeSection} searchParams={params} />
      <div className="finance-page">
        <FinanceSectionViews activeSection={activeSection}>
          {activeSection === "finance-overview" && (
          <div data-finance-section="finance-overview">
        <header className="page-heading" id="finance-overview">
          <div>
            <p className="eyebrow">TRANSACTIONS SUMMARY</p>

            <p className="page-subtitle finance-overview-subtitle">
              A clear view of cash flow, spending, savings, and investment
              trends, financial data for further analysis.
            </p>
          </div>
          <div className="finance-page-heading-actions">
            <DataExportMenu
              className="finance-page-export"
              title="Finance"
              sections={financeExportSections}
              layout="cards"
              cardStyles={[
                { accent: "#16834f", tint: "#eef7f2" },
                { accent: "#bb3d33", tint: "#fbefee" },
                { accent: "#202435", tint: "#f2f3f7" },
                { accent: "#16834f", tint: "#eef7f2" },
                { accent: "#b7791f", tint: "#faf5ea" },
              ]}
            />
            <span className="date-chip">{dateLabel(today)}</span>
          </div>
        </header>

        <section
          className="stats finance-stats"
          aria-label="Financial overview"
        >
          <div className="stat finance-stat-income">
            <span className="stat-label">Income in {monthLabel}</span>
            <b className="good">{money(monthIncome)}</b>
            <span className="stat-note">100% baseline for comparison</span>
          </div>
          <div className="stat finance-stat-expenses">
            <span className="stat-label">Expenses in {monthLabel}</span>
            <b className="bad">{money(monthTotal)}</b>
            <span className="stat-note">
              {expensePercentage
                ? `${expensePercentage} of income spent`
                : "No income to compare"}
            </span>
          </div>
          <div className="stat finance-stat-balance">
            <span className="stat-label">Available balance</span>
            <b>{money(availableBalance)}</b>
            <span className="stat-note">
              {balancePercentage
                ? `${balancePercentage} of income after expenses and savings`
                : "No income to compare"}
            </span>
          </div>
          <div className="stat finance-stat-savings">
            <span className="stat-label">Monthly savings</span>
            <b className="good">{money(monthSavings)}</b>
            <span className="stat-note">
              {savingsIncomePercentage
                ? `${savingsIncomePercentage} of income saved`
                : "No income to compare"}
            </span>
          </div>
          <div className="stat finance-stat-today">
            <span className="stat-label">Spent today</span>
            <b>{money(spentToday)}</b>
            <span className="stat-note">
              {todayPercentage
                ? `${spentTodayCount} expense${spentTodayCount === 1 ? "" : "s"} today · ${todayPercentage} of monthly income`
                : "No income to compare"}
            </span>
          </div>
        </section>
        <FinanceQuoteCard />
          </div>
          )}

          {activeSection === "expense" && (
          <div data-finance-section="expense">
        <ExpenseSectionTabs />

        <section className="finance-columns">
          <section
            className="panel daily-summary-panel"
            id="spending-snapshot"
            data-expandable-graph
          >
            <div
              id="expense"
              className="spending-snapshot-heading"
            >
              <div className="spend-total">
                <span className="spend-total-amount">{money(dayTotal)}</span>
                <span className="spend-caption">
                  Total spent on {dateLabel(selectedDate)}
                </span>
              </div>
              <div className="spending-snapshot-actions">
                <GraphExpandButton viewName="spending snapshot" />
                <ExpenseQuickEntryDialog
                  date={selectedDate}
                  todayAtDefaultValue={todayAtDefaultValue}
                />
              </div>
            </div>
            <div className="summary-metrics">
              <div className="summary-metric">
                <span>Expenses recorded</span>
                <strong>{dailyExpenses.length}</strong>
              </div>
              <div className="summary-metric">
                <span>Average per expense</span>
                <strong>
                  {dailyExpenses.length
                    ? money(dayTotal / dailyExpenses.length)
                    : "—"}
                </strong>
              </div>
              <div className="summary-metric">
                <span>Month total</span>
                <strong>{money(monthTotal)}</strong>
              </div>
              <div className="summary-metric">
                <span>Average per day this month</span>
                <strong>{money(monthAveragePerDay)}</strong>
              </div>
              <div className="summary-metric">
                <span>Registered days</span>
                <strong>{daysWithExpenses}</strong>
              </div>
              <div className="summary-metric">
                <span>Unregistered days</span>
                <strong>{daysWithoutExpenses}</strong>
              </div>
            </div>
            <section
              className="expense-calendar"
              aria-label={`${monthLabel} expense registration`}
            >
              <div className="expense-calendar-heading">
                <Link
                  className="expense-calendar-nav"
                  href={`/dashboard/finance?date=${selectedDate}&month=${previousMonth}&section=expense#spending-snapshot`}
                  aria-label="Previous month"
                >
                  &lt;
                </Link>
                <h3>{monthLabel}</h3>
                <Link
                  className="expense-calendar-nav"
                  href={`/dashboard/finance?date=${selectedDate}&month=${nextMonth}&section=expense#spending-snapshot`}
                  aria-label="Next month"
                >
                  &gt;
                </Link>
              </div>
              <div className="expense-calendar-weekdays">
                {WEEKDAYS.map((weekday) => (
                  <span className="expense-calendar-weekday" key={weekday}>
                    {weekday.slice(0, 2)}
                  </span>
                ))}
              </div>
              <div className="expense-calendar-days">
                {calendarOffsetDays.map((offset) => (
                  <span
                    className="expense-calendar-empty"
                    key={`empty-${offset}`}
                    aria-hidden="true"
                  />
                ))}
                {dailyTrend.map((day, index) => {
                  const registered = day.count > 0;
                  const selected = day.date === selectedDate;
                  return (
                    <Link
                      className={`expense-calendar-day ${registered ? "is-registered" : "is-unregistered"}${selected ? " is-selected" : ""}`}
                      href={`/dashboard/finance?date=${day.date}&month=${selectedMonth}&section=expense#spending-snapshot`}
                      aria-label={`${dateLabel(day.date)}: ${registered ? "registered" : "unregistered"}`}
                      aria-current={selected ? "date" : undefined}
                      key={day.date}
                    >
                      {index + 1}
                    </Link>
                  );
                })}
              </div>
              <div className="expense-calendar-legend">
                <span>
                  <i className="is-registered" aria-hidden="true" />
                  Registered
                </span>
                <span>
                  <i className="is-unregistered" aria-hidden="true" />
                  Unregistered
                </span>
              </div>
            </section>
            <p className="summary-footnote">
              {monthlyExpenses.length} expense
              {monthlyExpenses.length === 1 ? "" : "s"} across {daysInMonth}{" "}
              calendar days.
            </p>
          </section>
        </section>

        <section
          className="panel expense-trend-panel"
          id="monthly-activity"
          aria-labelledby="expense-trend-title"
          data-expandable-graph
        >
          <div className="trend-heading">
            <div>
              <p className="eyebrow">MONTHLY ACTIVITY</p>
              <h2 id="expense-trend-title">Daily spending trend</h2>
              <p className="section-copy">
                Expenses recorded each day in {monthLabel}.
              </p>
            </div>
            <div className="graph-card-heading">
              <span className="trend-legend">
                <span aria-hidden="true" /> Daily expenses
              </span>
              <GraphExpandButton />
            </div>
          </div>
          <div className="trend-chart-scroll">
            <svg
              className="trend-chart"
              viewBox={`0 0 ${chart.width} ${chart.height}`}
              role="img"
              aria-labelledby="expense-trend-title"
              aria-describedby="expense-trend-description"
            >
              <desc id="expense-trend-description">
                Bar chart showing total expenses for each day of the selected
                month. The selected date is highlighted.
              </desc>
              {[0, 1, 2, 3].map((tick) => {
                const y = chart.top + (plotHeight * tick) / 3;
                const value = chartMax * (1 - tick / 3);
                return (
                  <g key={tick} className="trend-gridline">
                    <line
                      x1={chart.left}
                      x2={chart.width - chart.right}
                      y1={y}
                      y2={y}
                    />
                    <text x={chart.left - 10} y={y + 4} textAnchor="end">
                      {formatChartAmount(value)}
                    </text>
                  </g>
                );
              })}
              {dailyTrend.map((day, index) => {
                const height = (day.total / chartMax) * plotHeight;
                const x =
                  chart.left + index * barSlot + (barSlot - barWidth) / 2;
                const y = chart.top + plotHeight - height;
                return (
                  <g key={day.date}>
                    <title>{`${dateLabel(day.date)}: ${money(day.total)} from ${day.count} ${day.count === 1 ? "expense" : "expenses"}`}</title>
                    <rect
                      className={
                        day.date === selectedDate
                          ? "trend-bar selected"
                          : "trend-bar"
                      }
                      x={x}
                      y={y}
                      width={barWidth}
                      height={height}
                      rx={Math.min(4, barWidth / 3)}
                      aria-label={`${dateLabel(day.date)}: ${money(day.total)} from ${day.count} ${day.count === 1 ? "expense" : "expenses"}`}
                    />
                    {(index % 5 === 0 || index === daysInMonth - 1) && (
                      <text
                        className={
                          day.date === selectedDate
                            ? "trend-day selected"
                            : "trend-day"
                        }
                        x={chart.left + index * barSlot + barSlot / 2}
                        y={chart.height - 10}
                        textAnchor="middle"
                      >
                        {index + 1}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        <ExpenseActivityCharts
          dailySpend={dailyTrend}
          monthStart={monthStart}
          monthTotal={monthTotal}
          monthIncome={monthIncome}
          availableBalance={availableBalance}
          monthSavings={monthSavings}
          expenseTrendMonths={Array.from({ length: 6 }, (_, index) => {
            const month = shiftMonth(selectedMonth, index - 5);
            const summaryMonth = summary.monthly.find((entry) => entry.month === month);
            return {
              month,
              label: new Intl.DateTimeFormat("en-US", {
                month: "short",
                year: "2-digit",
              }).format(new Date(`${month}-01T00:00:00`)),
              value: month === selectedMonth
                ? monthTotal
                : summaryMonth?.expense ?? null,
            };
          })}
        />

        {expenseCategorySlices.length > 0 && (
          <section
            className="expense-category-breakdown"
            aria-labelledby="expense-category-title"
            data-expandable-graph
          >
            <div className="expense-category-heading">
              <div>
                <p className="eyebrow">PIE CHART · MULTIPLE KPIS</p>
                <h3 id="expense-category-title">Expenses by category</h3>
                <p className="section-copy">
                  Category totals for{" "}
                  {new Intl.DateTimeFormat("en", {
                    month: "long",
                    year: "numeric",
                  }).format(new Date(`${monthStart}T12:00:00`))}
                  .
                </p>
              </div>
              <div className="graph-card-heading">
                <span>{expenseCategorySlices.length} categories</span>
                <GraphExpandButton />
              </div>
            </div>
            <div className="expense-category-content">
              <div className="expense-category-donut">
                <svg
                  viewBox="0 0 100 100"
                  role="img"
                  aria-label={`Monthly expense category distribution totaling ${money(monthTotal)}`}
                >
                  {expenseCategorySlices.map(
                    ({ category, total, count, share, color, start }) => {
                      const label =
                        expenseCategories.find(
                          ({ value }) => value === category,
                        )?.label ?? category;
                      return (
                        <circle
                          key={category}
                          className="expense-category-donut-slice"
                          cx="50"
                          cy="50"
                          r="34"
                          fill="none"
                          stroke={color}
                          strokeWidth="22"
                          pathLength="100"
                          strokeDasharray={`${share} ${100 - share}`}
                          strokeDashoffset={-start}
                          transform="rotate(-90 50 50)"
                          tabIndex={0}
                          aria-label={`${label}: ${money(total)} (${share.toFixed(1)}%), ${count} ${count === 1 ? "expense" : "expenses"}`}
                        >
                          <title>{`${label}: ${money(total)} (${share.toFixed(1)}%)`}</title>
                        </circle>
                      );
                    },
                  )}
                </svg>
                <span>
                  <small>Monthly total</small>
                  <strong>{money(monthTotal)}</strong>
                </span>
              </div>
              <ul className="expense-category-legend">
                {expenseCategorySlices.map(
                  ({ category, total, count, share, color }, rankIndex) => (
                    <li
                      key={category}
                      title={`${expenseCategories.find(({ value }) => value === category)?.label ?? category}: ${money(total)} (${share.toFixed(1)}%)`}
                    >
                      <div className="expense-category-name">
                        <span
                          className="expense-category-rank"
                          aria-label={`Rank ${rankIndex + 1}`}
                        >
                          {rankIndex + 1}
                          <sup>{ordinalRank(rankIndex + 1)}</sup>
                        </span>
                        <i
                          className="expense-category-swatch"
                          style={{ backgroundColor: color }}
                          aria-hidden="true"
                        />
                        <span>
                          {expenseCategories.find(
                            ({ value }) => value === category,
                          )?.label ?? category}
                        </span>
                      </div>
                      <div className="expense-category-metrics">
                        <strong>{money(total)}</strong>
                        <span>
                          {share.toFixed(1)}% · {count}{" "}
                          {count === 1 ? "expense" : "expenses"}
                        </span>
                      </div>
                    </li>
                  ),
                )}
              </ul>
            </div>
          </section>
        )}

        {monthlyExpenses.length > 0 && (
          <section
            className="expense-category-breakdown expense-today-at-breakdown"
            aria-labelledby="monthly-calendar-title"
            data-expandable-graph
          >
            <div className="expense-category-heading">
              <div>
                <p className="eyebrow">MONTHLY SPENDING CALENDAR</p>
                <h3 id="monthly-calendar-title">Expense heatmap</h3>
                <p className="section-copy">
                  Daily expense intensity in {monthLabel}. Darker cells represent higher spending.
                </p>
              </div>
              <div className="graph-card-heading">
                <span>{daysWithExpenses} active days</span>
                <GraphExpandButton />
              </div>
            </div>
            {(() => {
              const dailyExpenseTotals = [...expensesByDay.values()]
                .map(({ total }) => total)
                .filter((total) => total > 0);
              const minDailyExpense = Math.min(...dailyExpenseTotals);
              const maxDailyExpense = Math.max(...dailyExpenseTotals);
              const minLogExpense = Math.log1p(minDailyExpense);
              const logExpenseRange =
                Math.log1p(maxDailyExpense) - minLogExpense;
              const firstWeekday = new Date(`${monthStart}T12:00:00Z`).getUTCDay();
              return (
                <div className="expense-heatmap-calendar" aria-label={`Expense calendar for ${monthLabel}`}>
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((weekday) => (
                    <span className="expense-heatmap-weekday" key={weekday}>{weekday}</span>
                  ))}
                  {Array.from({ length: firstWeekday }, (_, index) => (
                    <span className="expense-heatmap-empty" key={`empty-${index}`} />
                  ))}
                  {Array.from({ length: daysInMonth }, (_, index) => {
                    const dayNumber = index + 1;
                    const date = `${selectedMonth}-${String(dayNumber).padStart(2, "0")}`;
                    const total = expensesByDay.get(date)?.total ?? 0;
                    const intensity =
                      total > 0
                        ? logExpenseRange > 0
                          ? 0.18 +
                            ((Math.log1p(total) - minLogExpense) /
                              logExpenseRange) *
                              0.82
                          : 1
                        : 0;
                    return (
                      <a
                        key={date}
                        className={`expense-heatmap-day${total > 0 ? " has-expenses" : ""}`}
                        href={`/dashboard/finance?date=${date}&month=${selectedMonth}&section=expense#spending-snapshot`}
                        style={total > 0 ? {
                          backgroundColor: `color-mix(in srgb, var(--primary) ${Math.round(intensity * 72)}%, var(--surface))`,
                          color: intensity >= 0.9 ? "var(--primary-ink)" : "var(--ink)",
                        } : undefined}
                        title={total > 0 ? `${date}: ${money(total)} spent` : `${date}: No expenses`}
                      >
                        <strong>{dayNumber}</strong>
                        {total > 0 && <span>{money(total)}</span>}
                      </a>
                    );
                  })}
                </div>
              );
            })()}
          </section>
        )}

        <section
          className="panel expense-history-panel"
          id="expense-management"
          data-expandable-graph
        >
          <div className="history-heading">
            <ExpenseDateFilter
              selectedDate={selectedDate}
              today={today}
              searchQuery={expenseSearchQuery}
            />
            <GraphExpandButton viewName="expense table" />
          </div>

          {sortedExpenseResults.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon" aria-hidden="true">
                ETB
              </span>
              <h3>
                {expenseSearchQuery
                  ? "No matching expenses"
                  : "No expenses for this day"}
              </h3>
              <p>
                {expenseSearchQuery
                  ? `No expenses match "${expenseSearchQuery}" across all dates.`
                  : "Add your first expense above or choose another date."}
              </p>
              {expenseSearchQuery && (
                <Link
                  className="btn btn-secondary"
                  href={`/dashboard/finance?date=${selectedDate}&section=expense#expense-management`}
                >
                  Clear search
                </Link>
              )}
            </div>
          ) : (
            <div className="scroll">
              <table className="expense-table">
                <colgroup>
                  <col className="expense-today-at-column" />
                  <col className="expense-rank-column" />
                  <col className="expense-name-column" />
                  <col className="expense-amount-column" />
                  <col className="expense-note-column" />
                  <col className="expense-manage-column" />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col">{expenseSearchQuery ? "Date" : "Today at"}</th>
                    <th className="expense-rank-heading">Rank</th>
                    <th>Expense</th>
                    <th className="num">Amount</th>
                    <th>Note</th>
                    <th className="actions-heading">Manage</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedExpenseResults.map((expense, index) => (
                    <tr key={expense.id}>
                      {expenseSearchQuery ? (
                        <td className="expense-today-at-cell">
                          <time dateTime={expense.date}>{expense.date}</time>
                        </td>
                      ) : index === 0 ? (
                        <td
                          className="expense-today-at-cell"
                          rowSpan={sortedExpenseResults.length}
                        >
                          {todayAtDefaultValue || "—"}
                        </td>
                      ) : null}
                      <td className="expense-rank-cell">
                        <span className="expense-rank">{index + 1}</span>
                      </td>
                      <td>
                        <span className="expense-category">
                          {expenseCategories.find(
                            ({ value }) => value === expense.category,
                          )?.label ?? expense.category}
                        </span>
                      </td>
                      <td className="num expense-amount">
                        −{money(expense.amount)}
                      </td>
                      <td className="expense-note-cell">
                        {expense.description || "—"}
                      </td>
                      <td>
                        <div className="expense-actions">
                          {expense.edirSavingId !== null ? (
                            <Link
                              className="clear-filter"
                              href={`/dashboard/finance?date=${selectedDate}&section=social-activities#social-activities`}
                              title="Manage this contribution in Social activities"
                            >
                              Edir
                            </Link>
                          ) : (
                            <>
                              <EditButton
                                title={`Edit ${
                                  expenseCategories.find(
                                    ({ value }) => value === expense.category,
                                  )?.label ?? expense.category
                                }`}
                                eyebrow=""
                                dialogClassName="expense-edit-dialog"
                                buttonIcon={(
                                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M12 20h9" />
                                    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
                                  </svg>
                                )}
                              >
                                <ActionForm
                                  action={updateTransaction.bind(null, expense.id)}
                                  submit="Save changes"
                                  className="stack expense-edit-form"
                                >
                                  <div className="expense-edit-details">
                                    <label>
                                      <span>
                                        Category
                                        <span className="required-field-marker" aria-hidden="true">
                                          *
                                        </span>
                                      </span>
                                      <select
                                        name="category"
                                        defaultValue={expense.category}
                                        required
                                      >
                                        {expense.category &&
                                          !expenseCategories.some(
                                            ({ value }) => value === expense.category,
                                          ) && (
                                            <option value={expense.category}>
                                              {expense.category}
                                            </option>
                                          )}
                                        {expenseCategories.map(({ value, label }) => (
                                          <option key={value} value={value}>
                                            {label}
                                          </option>
                                        ))}
                                      </select>
                                    </label>
                                    <label>
                                      <span>
                                        Amount
                                        <span className="required-field-marker" aria-hidden="true">
                                          *
                                        </span>
                                      </span>
                                      <CurrencyInput
                                        name="amount"
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        defaultValue={expense.amount}
                                        required
                                      />
                                    </label>
                                    <label>
                                      <span>
                                        Date
                                        <span className="required-field-marker" aria-hidden="true">
                                          *
                                        </span>
                                      </span>
                                      <input
                                        name="date"
                                        type="date"
                                        defaultValue={expense.date}
                                        required
                                      />
                                    </label>
                                    <label>
                                      <span>
                                        Today at
                                        <span className="required-field-marker" aria-hidden="true">
                                          *
                                        </span>
                                      </span>
                                      <input
                                        name="todayAt"
                                        type="text"
                                        maxLength={160}
                                        defaultValue={todayAtDefaultValue}
                                        required
                                      />
                                      <small>
                                        Shared by all expenses on this date.
                                      </small>
                                    </label>
                                  </div>
                                  <div className="expense-edit-secondary">
                                    <label>
                                      Note
                                      <textarea
                                        name="description"
                                        defaultValue={expense.description ?? ""}
                                        rows={3}
                                      />
                                    </label>
                                    <CurrentPasswordField />
                                  </div>
                                </ActionForm>
                              </EditButton>
                              {me.role === "admin" && (
                                <DeleteButton
                                  key={`delete-expense-${expense.id}`}
                                  action={deleteTransaction.bind(null, expense.id)}
                                  what="this expense"
                                />
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th />
                    <th />
                    <th>Daily total</th>
                    <th className="num expense-total-amount">{money(dayTotal)}</th>
                    <th />
                    <th />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </section>

          </div>
          )}

          {activeSection === "income" && (
          <div data-finance-section="income">
        <section className="panel income-panel" id="income">
          <IncomeTabs
            record={
              <div className="income-sources-heading">
                <p className="income-sources-label">All income sources</p>
                <div className="income-sources-actions">
                  <GraphExpandButton viewName="income overview" />
                  <IncomeEntryDialog date={today} />
                </div>
              </div>
            }
            manage={
              <>
                <div className="income-manage-actions">
                  <GraphExpandButton viewName="income records" />
                </div>
                <div className="income-content">
                  {incomes.length === 0 ? (
                    <p className="empty">
                      No income transactions to manage yet.
                    </p>
                  ) : (
                    <div className="income-groups">
                      {Object.entries(incomesByCategory)
                        .sort(([categoryA], [categoryB]) =>
                          categoryA.localeCompare(categoryB),
                        )
                        .map(([category, categoryIncomes]) => (
                          <details
                            className="income-category-group"
                            key={category}
                          >
                            <summary>
                              <span>{category}</span>
                              <span>
                                {money(
                                  categoryIncomes.reduce(
                                    (total, income) =>
                                      total + Number(income.amount),
                                    0,
                                  ),
                                )}
                              </span>
                            </summary>
                            <ul className="income-items">
                              {categoryIncomes.map((income) => (
                                <li className="income-item" key={income.id}>
                                  <div className="income-item-heading">
                                    <span>{dateLabel(income.date)}</span>
                                    <strong>{money(income.amount)}</strong>
                                  </div>
                                  {income.description && (
                                    <p className="income-item-description">
                                      {income.description}
                                    </p>
                                  )}
                                  <div className="income-item-actions">
                                    <EditButton
                                      title={`EDIT · ${income.category}`}
                                      eyebrow=""
                                      dialogClassName="income-edit-dialog"
                                      buttonIcon={(
                                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                          <path d="M12 20h9" />
                                          <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
                                        </svg>
                                      )}
                                    >
                                      <ActionForm
                                        action={updateTransaction.bind(
                                          null,
                                          income.id,
                                        )}
                                        submit="Save changes"
                                        className="income-edit-form"
                                      >
                                        <label className="income-edit-category">
                                          <span>
                                            Category
                                            <span className="required-field-marker" aria-hidden="true">
                                              *
                                            </span>
                                          </span>
                                          <input
                                            name="category"
                                            defaultValue={income.category}
                                            minLength={2}
                                            required
                                          />
                                        </label>
                                        <div className="income-edit-fields">
                                          <label>
                                            <span>
                                              Amount
                                              <span className="required-field-marker" aria-hidden="true">
                                                *
                                              </span>
                                            </span>
                                            <CurrencyInput
                                              name="amount"
                                              type="number"
                                              step="0.01"
                                              min="0.01"
                                              defaultValue={income.amount}
                                              required
                                            />
                                          </label>
                                          <label>
                                            <span>
                                              Date
                                              <span className="required-field-marker" aria-hidden="true">
                                                *
                                              </span>
                                            </span>
                                            <input
                                              name="date"
                                              type="date"
                                              defaultValue={income.date}
                                              required
                                            />
                                          </label>
                                        </div>
                                        <label className="income-edit-description">
                                          Description
                                          <textarea
                                            name="description"
                                            defaultValue={
                                              income.description ?? ""
                                            }
                                            rows={3}
                                          />
                                        </label>
                                        <CurrentPasswordField />
                                      </ActionForm>
                                    </EditButton>
                                    {me.role === "admin" && (
                                      <DeleteButton
                                        key={`delete-income-${income.id}`}
                                        action={deleteTransaction.bind(
                                          null,
                                          income.id,
                                        )}
                                        what={`income "${income.category}"`}
                                      />
                                    )}
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </details>
                        ))}
                    </div>
                  )}
                </div>
              </>
            }
          >
            <div className="income-overview">
              <div className="income-metrics">
                <section className="income-total-card" aria-label="Total income">
                  <span>Total income</span>
                  <strong>{money(summary.income)}</strong>
                  <small>All recorded income</small>
                </section>
                <section
                  className="income-total-card"
                  aria-label="Average daily income"
                >
                  <span>Daily average income</span>
                  <strong>{money(averageDailyIncome)}</strong>
                  <small>
                    {incomeCalendarDays
                      ? `Across ${incomeCalendarDays} calendar ${incomeCalendarDays === 1 ? "day" : "days"} since first income`
                      : "No income recorded yet"}
                  </small>
                </section>
                <section
                  className="income-total-card"
                  aria-label="Average monthly income"
                >
                  <span>Monthly average income</span>
                  <strong>{money(averageMonthlyIncome)}</strong>
                  <small>
                    {incomeCalendarMonths
                      ? `Across ${incomeCalendarMonths} calendar ${incomeCalendarMonths === 1 ? "month" : "months"} since first income`
                      : "No income recorded yet"}
                  </small>
                </section>
                <section
                  className="income-total-card"
                  aria-label="Average annual income"
                >
                  <span>Annual average income</span>
                  <strong>{money(averageAnnualIncome)}</strong>
                  <small>
                    {incomeCalendarYears
                      ? `Across ${incomeCalendarYears} calendar ${incomeCalendarYears === 1 ? "year" : "years"} since first income`
                      : "No income recorded yet"}
                  </small>
                </section>
              </div>
              <section
                className="income-monthly-panel"
                aria-labelledby="income-monthly-title"
                data-expandable-graph
              >
                <div className="trend-heading graph-card-heading">
                  <div>
                    <p className="eyebrow">INCOME TREND</p>
                    <h2 id="income-monthly-title">Monthly income</h2>
                  </div>
                  <GraphExpandButton />
                </div>
                {incomePoints.length === 0 ? (
                  <p className="empty">No income has been recorded yet.</p>
                ) : (
                  <div className="trend-chart-scroll">
                    <svg
                      className="trend-chart income-monthly-chart"
                      viewBox={`0 0 ${incomeChart.width} ${incomeChart.height}`}
                      role="img"
                      aria-labelledby="income-monthly-title"
                      aria-describedby="income-monthly-description"
                    >
                      <desc id="income-monthly-description">
                        Monthly income totals for the most recent months with
                        recorded transactions.
                      </desc>
                      {[0, 0.5, 1].map((fraction) => {
                        const y =
                          incomeChart.top + incomePlotHeight * (1 - fraction);
                        return (
                          <g key={fraction} className="trend-gridline">
                            <line
                              x1={incomeChart.left}
                              x2={incomeChart.width - incomeChart.right}
                              y1={y}
                              y2={y}
                            />
                            <text
                              x={incomeChart.left - 10}
                              y={y + 4}
                              textAnchor="end"
                            >
                              {formatChartAmount(incomeChartMax * fraction)}
                            </text>
                          </g>
                        );
                      })}
                      {incomePoints.length > 1 && (
                        <path className="income-line" d={incomeLine} />
                      )}
                      {incomePoints.map(({ month, income, x, y }) => (
                        <g key={month}>
                          <circle
                            className="income-point"
                            cx={x}
                            cy={y}
                            r="4"
                            tabIndex={0}
                            aria-label={`${month}: ${money(income)} income`}
                          />
                          <text
                            className="trend-day"
                            x={x}
                            y={incomeChart.height - 12}
                            textAnchor="middle"
                          >
                            {new Intl.DateTimeFormat("en", {
                              month: "short",
                            }).format(new Date(`${month}-01T12:00:00`))}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>
                )}
                <div className="income-source-share" data-expandable-graph>
                  <div className="graph-card-heading">
                    <div>
                      <p className="eyebrow">INCOME MIX</p>
                      <h3>Share by source</h3>
                      {incomeCategorySlices.length > 0 && (
                        <p className="income-source-insight">
                          Top source:{" "}
                          <strong>{incomeCategorySlices[0].category}</strong> (
                          {incomeCategorySlices[0].share.toFixed(1)}% of income)
                        </p>
                      )}
                    </div>
                    <GraphExpandButton />
                  </div>
                  {incomeCategorySlices.length === 0 ? (
                    <p className="empty">No income sources to compare yet.</p>
                  ) : (
                    <div className="income-source-chart">
                      <div
                        className="income-source-donut"
                        role="img"
                        aria-label={`Income by source: ${incomeCategorySlices
                          .map(
                            ({ category, share }) =>
                              `${category} ${share.toFixed(1)}%`,
                          )
                          .join(", ")}`}
                        style={{ background: incomeCategoryDonut }}
                      >
                        <span>
                          <strong>{money(incomeCategoryTotal)}</strong>
                          <small>Total</small>
                        </span>
                      </div>
                      <ul className="income-source-legend">
                        {incomeCategorySlices.map(
                          ({ category, total, share, color }) => (
                            <li key={category}>
                              <span className="income-source-label">
                                <span
                                  className="income-source-swatch"
                                  style={{ backgroundColor: color }}
                                  aria-hidden="true"
                                />
                                <span>{category}</span>
                              </span>
                              <strong>{money(total)}</strong>
                              <span>{share.toFixed(1)}%</span>
                            </li>
                          ),
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              </section>
              <section
                className="income-category-panel"
                aria-labelledby="income-category-title"
                data-expandable-graph
              >
                <div className="graph-card-heading">
                  <div>
                    <p className="eyebrow">INCOME SOURCES</p>
                    <h2 id="income-category-title">Income by category</h2>
                  </div>
                  <GraphExpandButton />
                </div>
                {summary.incomeByCategory.length === 0 ? (
                  <p className="empty">No income has been recorded yet.</p>
                ) : (
                  <ol className="income-category-chart">
                    {summary.incomeByCategory.map(({ category, total }) => (
                      <li key={category} className="income-category-row">
                        <span className="income-category-name">{category}</span>
                        <span
                          className="income-category-track"
                          role="progressbar"
                          aria-label={`${category} income`}
                          aria-valuemin={0}
                          aria-valuemax={incomeCategoryMax}
                          aria-valuenow={total}
                        >
                          <span
                            className="income-category-fill"
                            style={{
                              width: `${(total / incomeCategoryMax) * 100}%`,
                            }}
                          />
                        </span>
                        <strong>{money(total)}</strong>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            </div>
          </IncomeTabs>
        </section>
          </div>
          )}

          {activeSection === "saving" && (
          <div data-finance-section="saving">
        <section
          className="scroll-mt-8 rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-5 pb-5 pt-0 shadow-sm sm:px-7 sm:pb-7"
          id="saving"
          aria-label="Savings plan"
        >
          <SavingsTabs
            plan={
              <div className="savings-plan-layout">
                <div className="savings-plan-goals">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h3 className="text-lg font-semibold">
                        Your savings goals
                      </h3>
                      {savingsGoals.length > 0 && (
                        <span className="text-sm text-[var(--muted)]">
                          {savingsPercentage}% saved
                        </span>
                      )}
                    </div>
                    <CreateSavingsPlanDialog accounts={savingsGoals} />
                  </div>
                  {savingsGoals.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[var(--line)] px-5 py-10 text-center">
                      <p className="mb-1 font-medium">No savings goals yet</p>
                      <p className="text-sm text-[var(--muted)]">
                        Create your first goal to start tracking your progress.
                      </p>
                    </div>
                  ) : (
                    <SavingsGoalSelector
                      goals={savingsGoals.map((goal) => ({
                        id: goal.id,
                        name: goal.bankName || goal.name,
                        logoMimeType: goal.logoMimeType,
                        logoFit: goal.logoFit,
                        logoScale: goal.logoScale,
                      }))}
                      cards={savingsGoals.map((goal) => {
                        const saved = Number(goal.currentAmount);
                        const target = Number(goal.targetAmount ?? 0);
                        const displayName = goal.bankName || goal.name;
                        const progress =
                          target > 0
                            ? Math.min(100, Math.round((saved / target) * 100))
                            : 0;
                        const complete = target > 0 && saved >= target;
                        return (
                          <div
                            key={goal.id}
                            className="rounded-xl border border-[var(--line)] p-4 sm:p-5"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <SavingsAccountLogo
                                  accountId={goal.id}
                                  name={displayName}
                                  hasLogo={Boolean(goal.logoMimeType)}
                                  fit={goal.logoFit ?? "contain"}
                                  scale={goal.logoScale ?? "normal"}
                                  size="small"
                                />
                                <div>
                                  <h4 className="font-semibold">
                                    {displayName}
                                  </h4>
                                </div>
                              </div>
                              {complete ? (
                                <span className="rounded-full bg-[color-mix(in_srgb,var(--good)_12%,var(--surface))] px-3 py-1 text-xs font-semibold text-[var(--good)]">
                                  Goal reached
                                </span>
                              ) : target > 0 ? (
                                <span className="text-sm font-semibold text-[var(--primary)]">
                                  {progress}%
                                </span>
                              ) : (
                                <span className="text-sm font-medium text-[var(--muted)]">
                                  Account
                                </span>
                              )}
                            </div>
                            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                              <div>
                                <dt className="text-xs text-[var(--muted)]">
                                  Target amount
                                </dt>
                                <dd className="font-medium">
                                  {goal.targetAmount != null
                                    ? money(Number(goal.targetAmount))
                                    : "Not set"}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-xs text-[var(--muted)]">
                                  Target date
                                </dt>
                                <dd className="font-medium">
                                  {goal.targetDate
                                    ? new Intl.DateTimeFormat("en", {
                                        month: "short",
                                        day: "numeric",
                                        year: "numeric",
                                      }).format(
                                        new Date(`${goal.targetDate}T12:00:00`),
                                      )
                                    : "Not set"}
                                </dd>
                              </div>
                              <div className="col-span-2">
                                <dt className="text-xs text-[var(--muted)]">
                                  Note
                                </dt>
                                <dd className="break-words font-medium">
                                  {goal.description || "Not set"}
                                </dd>
                              </div>
                            </dl>
                            <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
                              <div className="flex flex-wrap items-end gap-3">
                                {!complete && (
                                  <ActionForm
                                    action={addSavingsContribution.bind(
                                      null,
                                      goal.id,
                                    )}
                                    submit="Add savings"
                                  >
                                    <label className="grid gap-1 text-xs font-medium">
                                      Contribution
                                      <CurrencyInput
                                        wrapperClassName="px-2"
                                        inputClassName="w-28 bg-transparent text-sm text-[var(--ink)] outline-none"
                                        name="amount"
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        placeholder="0.00"
                                        required
                                      />
                                    </label>
                                    <SavingsPeriodFields />
                                  </ActionForm>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-3">
                                <EditButton
                                  title={`Edit ${goal.name} savings goal`}
                                  eyebrow=""
                                  dialogClassName="savings-goal-edit-dialog"
                                >
                                  <ActionForm
                                    action={updateSavingsGoal.bind(
                                      null,
                                      goal.id,
                                    )}
                                    className="savings-goal-edit-form"
                                    submit="Save goal"
                                  >
                                    <label className="grid gap-1.5 text-sm font-medium">
                                      <span>
                                        Goal name
                                        <span className="required-field-marker" aria-hidden="true">
                                          *
                                        </span>
                                      </span>
                                      <input
                                        className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
                                        name="name"
                                        defaultValue={goal.name}
                                        minLength={2}
                                        required
                                      />
                                    </label>
                                    <label className="grid gap-1.5 text-sm font-medium">
                                      <span>
                                        Target amount
                                        {goal.targetAmount != null && (
                                          <span className="required-field-marker" aria-hidden="true">
                                            *
                                          </span>
                                        )}
                                      </span>
                                      <CurrencyInput
                                        name="targetAmount"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        defaultValue={goal.targetAmount ?? ""}
                                        required={goal.targetAmount != null}
                                      />
                                    </label>
                                    <label className="grid gap-1.5 text-sm font-medium">
                                      <span>
                                        Target date
                                      </span>
                                      <input
                                        className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
                                        name="targetDate"
                                        type="date"
                                        defaultValue={goal.targetDate ?? ""}
                                      />
                                    </label>
                                    <label className="savings-goal-note-field grid gap-1.5 text-sm font-medium">
                                      <span>
                                        Note
                                      </span>
                                      <textarea
                                        className="min-h-24 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-[var(--ink)]"
                                        name="description"
                                        defaultValue={goal.description ?? ""}
                                      />
                                    </label>
                                    <CurrentPasswordField />
                                  </ActionForm>
                                </EditButton>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    />
                  )}
                </div>
              </div>
            }
            accounts={
              <section
                aria-labelledby="saving-accounts-heading"
                data-expandable-graph
              >
                <div className="savings-accounts-heading mb-5 flex items-start justify-between gap-4">
                  <div>
                    <h3
                      id="saving-accounts-heading"
                      className="text-lg font-semibold"
                    >
                      Savings accounts
                    </h3>
                    <p className="mt-1 text-sm text-[var(--muted)]">
                      Keep your bank details, account status, and savings
                      progress together.
                    </p>
                  </div>
                  <div className="savings-accounts-header-actions">
                    <GraphExpandButton viewName="savings accounts" />
                    <AddSavingsAccountDialog />
                  </div>
                </div>
                <div className="mb-5 flex flex-wrap gap-2 text-sm">
                  <span className="rounded-full bg-emerald-500/10 px-3 py-1.5 font-medium text-emerald-700 dark:text-emerald-300">
                    {
                      savingsGoals.filter(
                        (goal) => goal.accountStatus === "open",
                      ).length
                    }{" "}
                    open
                  </span>
                  <span className="rounded-full bg-slate-500/10 px-3 py-1.5 font-medium text-[var(--muted)]">
                    {
                      savingsGoals.filter(
                        (goal) => goal.accountStatus === "closed",
                      ).length
                    }{" "}
                    closed
                  </span>
                  <span className="rounded-full bg-[color-mix(in_srgb,var(--primary)_5%,var(--surface))] px-3 py-1.5 font-medium text-[var(--muted)]">
                    Other {money(totalOtherSaved)}
                  </span>
                  <span className="rounded-full bg-[color-mix(in_srgb,var(--primary)_8%,var(--surface))] px-3 py-1.5 font-semibold text-[var(--ink)]">
                    {money(totalAllSavings)} total
                  </span>
                </div>
                {savingsGoals.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[var(--line)] px-5 py-10 text-center">
                    <p className="mb-1 font-medium">No savings accounts yet</p>
                    <p className="text-sm text-[var(--muted)]">
                      Use the plus button above to get started.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
                    <table className="savings-account-table w-full min-w-[980px] border-collapse text-left text-sm">
                      <caption className="sr-only">
                        Savings account details and balances
                      </caption>
                      <thead className="bg-[color-mix(in_srgb,var(--primary)_6%,var(--surface))] text-xs uppercase tracking-wide text-[var(--muted)]">
                        <tr>
                          <th scope="col" className="px-4 py-3 font-semibold">
                            Account
                          </th>
                          <th scope="col" className="px-4 py-3 font-semibold">
                            Bank
                          </th>
                          <th scope="col" className="px-4 py-3 font-semibold">
                            Account number
                          </th>
                          <th scope="col" className="px-4 py-3 font-semibold">
                            Status
                          </th>
                          <th scope="col" className="px-4 py-3 font-semibold">
                            Balance
                          </th>
                          <th scope="col" className="px-4 py-3 font-semibold">
                            Progress
                          </th>
                          <th scope="col" className="px-4 py-3 font-semibold">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--line)]">
                        {savingsGoals.map((goal) => {
                          const saved = Number(goal.currentAmount);
                          const target = Number(goal.targetAmount ?? 0);
                          const progress =
                            target > 0
                              ? Math.min(
                                  100,
                                  Math.round((saved / target) * 100),
                                )
                              : 0;
                          const isOpen = goal.accountStatus === "open";
                          return (
                            <tr
                              key={goal.id}
                              className="align-top transition-colors hover:bg-[color-mix(in_srgb,var(--primary)_3%,var(--surface))]"
                            >
                              <th
                                scope="row"
                                className="px-4 py-4 font-semibold text-[var(--ink)]"
                              >
                                <span className="flex items-center gap-3">
                                  <SavingsAccountLogo
                                    accountId={goal.id}
                                    name={goal.name}
                                    hasLogo={Boolean(goal.logoMimeType)}
                                    fit={goal.logoFit ?? "contain"}
                                    scale={goal.logoScale ?? "normal"}
                                  />
                                  <span>
                                    {goal.name}
                                    <span className="mt-1 block text-xs font-normal text-[var(--muted)]">
                                      {target > 0
                                        ? `Target ${money(target)}`
                                        : "No target set"}
                                    </span>
                                  </span>
                                </span>
                              </th>
                              <td className="px-4 py-4 text-[var(--muted)]">
                                {goal.bankName || "Not provided"}
                              </td>
                              <td className="whitespace-nowrap px-4 py-4 font-mono text-xs tracking-wide text-[var(--ink)]">
                                {goal.accountNumber || "Not provided"}
                              </td>
                              <td className="px-4 py-4">
                                <span
                                  className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                                    isOpen
                                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                      : "bg-slate-500/10 text-[var(--muted)]"
                                  }`}
                                >
                                  <span
                                    className={`size-1.5 rounded-full ${isOpen ? "bg-emerald-500" : "bg-slate-400"}`}
                                  />
                                  {goal.accountStatus || "open"}
                                </span>
                              </td>
                              <td className="whitespace-nowrap px-4 py-4 font-semibold text-[var(--ink)]">
                                {money(saved)}
                              </td>
                              <td className="min-w-44 px-4 py-4">
                                <div
                                  className="h-2 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--primary)_12%,var(--surface))]"
                                  role="progressbar"
                                  aria-label={`${goal.name} savings progress`}
                                  aria-valuemin={0}
                                  aria-valuemax={100}
                                  aria-valuenow={progress}
                                >
                                  <div
                                    className="h-full rounded-full bg-[var(--primary)] transition-[width]"
                                    style={{ width: `${progress}%` }}
                                  />
                                </div>
                                <span className="mt-1.5 block text-xs text-[var(--muted)]">
                                  {progress}% of target
                                </span>
                              </td>
                              <td className="px-4 py-4">
                                <div
                                  className="savings-account-actions"
                                  role="group"
                                  aria-label={`Actions for ${goal.name}`}
                                >
                                  <EditButton
                                    title={`Edit ${goal.name} savings account`}
                                    eyebrow=""
                                    dialogClassName="savings-account-edit-dialog"
                                  >
                                    <ActionForm
                                      action={updateSavingsAccount.bind(
                                        null,
                                        goal.id,
                                      )}
                                      submit="Save changes"
                                      className="stack savings-account-edit-form"
                                    >
                                      <fieldset className="savings-account-edit-group savings-account-details-group">
                                        <legend>Account details</legend>
                                        <label className="savings-account-name-field grid gap-1.5 text-sm font-medium">
                                          Account name
                                          <input
                                            className="min-h-10 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
                                            name="name"
                                            defaultValue={goal.name}
                                            minLength={2}
                                            maxLength={120}
                                            required
                                          />
                                        </label>
                                        <label className="savings-account-bank-field grid gap-1.5 text-sm font-medium">
                                          Bank name
                                          <input
                                            className="min-h-10 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
                                            name="bankName"
                                            defaultValue={goal.bankName ?? ""}
                                            maxLength={120}
                                          />
                                        </label>
                                        <label className="grid gap-1.5 text-sm font-medium">
                                          Account number
                                          <input
                                            className="min-h-10 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 font-mono text-[var(--ink)]"
                                            name="accountNumber"
                                            defaultValue={goal.accountNumber ?? ""}
                                            maxLength={64}
                                          />
                                        </label>
                                        <label className="savings-account-status-field grid gap-1.5 text-sm font-medium">
                                          Account status
                                          <select
                                            className="min-h-10 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
                                            name="accountStatus"
                                            defaultValue={goal.accountStatus || "open"}
                                          >
                                            <option value="open">
                                              Open account
                                            </option>
                                            <option value="closed">
                                              Closed account
                                            </option>
                                          </select>
                                        </label>
                                      </fieldset>
                                      <fieldset className="savings-account-edit-group savings-account-branding-group">
                                        <legend>Logo &amp; verification</legend>
                                        <SavingsAccountLogoPicker
                                          accountId={goal.id}
                                          name={goal.name}
                                          hasLogo={Boolean(goal.logoMimeType)}
                                          label="Replace logo"
                                          initialFit={goal.logoFit ?? "contain"}
                                          initialScale={goal.logoScale ?? "normal"}
                                        />
                                        <CurrentPasswordField />
                                      </fieldset>
                                    </ActionForm>
                                  </EditButton>
                                  {me.role === "admin" && (
                                    <DeleteButton
                                      key={`delete-savings-${goal.id}`}
                                      action={deleteSavingsGoal.bind(
                                        null,
                                        goal.id,
                                      )}
                                      what={`savings account "${goal.name}"`}
                                    />
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            }
            analysis={
              <section
                aria-labelledby="saving-analysis-heading"
                data-expandable-graph
              >
                <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h3
                      id="saving-analysis-heading"
                      className="text-lg font-semibold"
                    >
                      Saving analysis
                    </h3>
                    <p className="mt-1 text-sm text-[var(--muted)]">
                      Progress across all your savings goals.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <GraphExpandButton viewName="saving analysis" />
                    <AddSavingsDialog
                      goals={savingsGoals.map(({ id, name }) => ({
                        id,
                        name,
                      }))}
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl border border-[var(--line)] p-4">
                    <span className="text-sm text-[var(--muted)]">
                      Total saved
                    </span>
                    <strong className="mt-1 block text-xl text-[var(--good)]">
                      {money(totalAllSavings)}
                    </strong>
                  </div>
                  <div className="rounded-xl border border-[var(--line)] p-4">
                    <span className="text-sm text-[var(--muted)]">
                      Other savings
                    </span>
                    <strong className="mt-1 block text-xl">
                      {money(totalOtherSaved)}
                    </strong>
                  </div>
                  <div className="rounded-xl border border-[var(--line)] p-4">
                    <span className="text-sm text-[var(--muted)]">
                      Remaining to target
                    </span>
                    <strong className="mt-1 block text-xl">
                      {money(totalSavingsRemaining)}
                    </strong>
                  </div>
                  <div className="rounded-xl border border-[var(--line)] p-4">
                    <span className="text-sm text-[var(--muted)]">
                      Goals reached
                    </span>
                    <strong className="mt-1 block text-xl">
                      {completedSavingsGoals} of{" "}
                      {savingsGoalsWithTargets.length}
                    </strong>
                  </div>
                </div>
                <div className="mt-6 rounded-xl border border-[var(--line)] p-4 sm:p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="font-semibold">Overall target progress</h4>
                    <span className="text-sm font-semibold text-[var(--good)]">
                      {savingsProgress}%
                    </span>
                  </div>
                  <div
                    className="savings-overall-progress-track mt-3 h-3 overflow-hidden rounded-full"
                    role="progressbar"
                    aria-label="Overall savings progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={savingsProgress}
                  >
                    <div
                      className="savings-overall-progress-fill h-full rounded-full transition-[width]"
                      style={{ width: `${savingsProgress}%` }}
                    />
                  </div>
                  <p className="mt-2 text-sm text-[var(--muted)]">
                    {money(totalSavedTowardGoals)} saved toward{" "}
                    {money(totalSavingsTarget)} in goals
                  </p>
                </div>
                {savingsGoals.length > 0 && (
                  <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                    {savingsGoals.map((goal) => {
                      const target = Number(goal.targetAmount ?? 0);
                      const monthly =
                        monthlySavingsByGoal.get(goal.id) ?? 0;
                      const progress =
                        target > 0
                          ? Math.max(
                              0,
                              Math.min(
                                100,
                                Math.round((monthly / target) * 100),
                              ),
                            )
                          : 0;
                      return (
                        <li
                          key={goal.id}
                          className="rounded-xl border border-[var(--line)] p-4"
                        >
                          <div className="flex justify-between gap-3 text-sm">
                            <span className="font-medium">{goal.name}</span>
                            <span className="text-[var(--muted)]">
                              {target > 0 ? `${progress}%` : "Account"}
                            </span>
                          </div>
                          <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-[var(--muted)]">
                            <span>Monthly: {money(monthly)}</span>
                            <span>
                              Target: {target > 0 ? money(target) : "Not set"}
                            </span>
                          </p>
                          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--primary)_12%,var(--surface))]">
                            <div
                              className="h-full rounded-full bg-[var(--primary)]"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <SavingsAnalysis
                  accounts={savingsGoals.map((goal) => ({
                    id: goal.id,
                    name: goal.bankName || goal.name,
                    logoMimeType: goal.logoMimeType,
                    logoFit: goal.logoFit,
                    logoScale: goal.logoScale,
                  }))}
                  contributions={savingsContributions}
                  currentDate={monthStart}
                />
              </section>
            }
          />
        </section>
          </div>
          )}

          {activeSection === "social-activities" && (
          <div data-finance-section="social-activities">
        <SocialActivitiesSection
          expenses={monthlyExpenses}
          otherSavings={otherSavings}
          edirNames={edirNames}
          debts={debts}
          selectedDate={selectedDate}
          monthLabel={monthLabel}
          isAdmin={me.role === "admin"}
        />
          </div>
          )}

          {activeSection === "investment" && (
          <div data-finance-section="investment">
        <InvestmentSection
          investments={investments}
          today={today}
          isAdmin={me.role === "admin"}
        />
        <InvestmentManagementSection
          today={today}
          canManage={canManageInvestments}
          isAdmin={me.role === "admin"}
          users={investmentUsers}
          types={investmentTypes}
          investors={investorProfiles}
          projects={investmentProjects}
          investments={managedInvestments}
          transactions={investmentTransactions}
          expenses={projectExpenses}
          revenues={projectRevenues}
          assets={investmentAssets}
          returns={investmentReturns}
          risks={investmentRisks}
          reports={investmentReports}
        />
          </div>
          )}

          {activeSection === "business" && (
          <div data-finance-section="business">
        <BusinessSection
          initiatives={businessInitiatives}
          today={today}
          isAdmin={me.role === "admin"}
        />
          </div>
          )}

          {activeSection === "debt" && (
          <div data-finance-section="debt">
        <DebtManagementSection
          debts={debts}
          edirNames={edirNames}
          today={today}
          isAdmin={me.role === "admin"}
        />
          </div>
          )}
        </FinanceSectionViews>
      </div>
    </div>
  );
}
