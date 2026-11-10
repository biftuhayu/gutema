import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { DeleteButton } from "@/components/Buttons";
import { FinanceSectionNav } from "@/components/FinanceSectionNav";
import { IncomeExportButtons } from "@/components/IncomeExportButtons";
import { api, getMe, money } from "@/lib/api";
import type { Summary, Tour, Transaction } from "@/lib/types";
import {
  createExpense,
  createTransaction,
  deleteTransaction,
  updateTransaction,
} from "../actions";

type SearchParams = Promise<{ date?: string }>;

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

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${value}T12:00:00`));
}

export default async function FinancePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const today = localDate();
  const selectedDate = validDate(params.date) ? params.date! : today;
  const monthStart = `${selectedDate.slice(0, 7)}-01`;
  const monthEnd = localDate(
    new Date(
      Number(selectedDate.slice(0, 4)),
      Number(selectedDate.slice(5, 7)),
      0,
    ),
  );
  const [me, summary, tours, dailyExpenses, monthlyExpenses, incomes] =
    await Promise.all([
      getMe(),
      api<Summary>("/finance/summary"),
      api<Tour[]>("/tours"),
      api<Transaction[]>(
        `/finance/transactions?type=expense&from=${selectedDate}&to=${selectedDate}`,
      ),
      api<Transaction[]>(
        `/finance/transactions?type=expense&from=${monthStart}&to=${monthEnd}`,
      ),
      api<Transaction[]>("/finance/transactions?type=income"),
    ]);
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
  const incomeCalendarDays = firstIncomeDay === null
    ? 0
    : Math.max(1, Math.floor((todayDay - firstIncomeDay) / 86_400_000) + 1);
  const averageDailyIncome = incomeCalendarDays
    ? Number(summary.income) / incomeCalendarDays
    : 0;
  const firstIncomeMonth = firstIncomeDate
    ? Number(firstIncomeDate.slice(0, 4)) * 12 +
      Number(firstIncomeDate.slice(5, 7)) - 1
    : null;
  const currentMonth = Number(today.slice(0, 4)) * 12 +
    Number(today.slice(5, 7)) - 1;
  const incomeCalendarMonths = firstIncomeMonth === null
    ? 0
    : Math.max(1, currentMonth - firstIncomeMonth + 1);
  const averageMonthlyIncome = incomeCalendarMonths
    ? Number(summary.income) / incomeCalendarMonths
    : 0;
  const firstIncomeYear = firstIncomeDate
    ? Number(firstIncomeDate.slice(0, 4))
    : null;
  const currentYear = Number(today.slice(0, 4));
  const incomeCalendarYears = firstIncomeYear === null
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
  const daysInMonth = Number(monthEnd.slice(-2));
  const dailyTrend = Array.from({ length: daysInMonth }, (_, index) => ({
    date: `${monthStart.slice(0, 7)}-${String(index + 1).padStart(2, "0")}`,
    total: 0,
  }));
  for (const expense of monthlyExpenses) {
    const dayIndex = Number(expense.date.slice(-2)) - 1;
    if (dayIndex >= 0 && dayIndex < dailyTrend.length) {
      dailyTrend[dayIndex].total += Number(expense.amount);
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
      currency: "USD",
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
        color: `hsl(${(index * 67 + 190) % 360} 58% 42%)`,
        start,
        end: incomeCategoryOffset,
      };
    });
  const incomeCategoryDonut = `conic-gradient(${incomeCategorySlices
    .map(({ color, start, end }) => `${color} ${start}% ${end}%`)
    .join(", ")})`;

  return (
    <div className="finance-layout">
      <FinanceSectionNav />
      <div className="finance-page">
        <header className="page-heading" id="finance-overview">
          <div>
            <p className="eyebrow">MONEY MANAGEMENT</p>
            <h1>Finance</h1>
            <p className="page-subtitle">
              A clear view of your cash flow and day-to-day spending.
            </p>
          </div>
          <span className="date-chip">{dateLabel(today)}</span>
        </header>

        <section
          className="stats finance-stats"
          aria-label="Financial overview"
        >
          <div className="stat">
            <span className="stat-label">Total income</span>
            <b className="good">{money(summary.income)}</b>
            <span className="stat-note">All recorded income</span>
          </div>
          <div className="stat">
            <span className="stat-label">Total expenses</span>
            <b className="bad">{money(summary.expense)}</b>
            <span className="stat-note">All recorded expenses</span>
          </div>
          <div className="stat">
            <span className="stat-label">Available balance</span>
            <b>{money(summary.balance)}</b>
            <span className="stat-note">Income minus expenses</span>
          </div>
          <div className="stat stat-highlight">
            <span className="stat-label">Spent today</span>
            <b>{money(selectedDate === today ? dayTotal : 0)}</b>
            <span className="stat-note">
              {selectedDate === today
                ? `${dailyExpenses.length} expense${dailyExpenses.length === 1 ? "" : "s"} today`
                : "Today"}
            </span>
          </div>
        </section>

        <section className="finance-columns">
          <section className="panel expense-form-panel" id="expense">
            <div className="section-heading">
              <div>
                <p className="eyebrow">QUICK ENTRY</p>
                <h2>Record an expense</h2>
              </div>
              <span className="section-icon" aria-hidden="true">
                $
              </span>
            </div>
            <p className="section-copy">
              Log a payment and keep your daily spending up to date.
            </p>
            <ActionForm action={createExpense} submit="Add expense">
              <div className="grid">
                <label>
                  Category
                  <input
                    name="category"
                    list="expense-categories"
                    placeholder="e.g. Fuel"
                    minLength={2}
                    required
                  />
                  <datalist id="expense-categories">
                    <option value="Field expenses" />
                    <option value="Meals" />
                    <option value="Transport" />
                    <option value="Accommodation" />
                    <option value="Social activities" />
                    <option value="Other" />
                  </datalist>
                </label>
                <label>
                  Amount
                  <span className="amount-input">
                    <span aria-hidden="true">$</span>
                    <input
                      name="amount"
                      type="number"
                      step="0.01"
                      min="0.01"
                      placeholder="0.00"
                      required
                    />
                  </span>
                </label>
                <label>
                  Date
                  <input
                    name="date"
                    type="date"
                    defaultValue={selectedDate}
                    required
                  />
                </label>
                <label>
                  Tour <span className="optional">(optional)</span>
                  <select name="tourId" defaultValue="">
                    <option value="">General expense</option>
                    {tours.map((tour) => (
                      <option key={tour.id} value={tour.id}>
                        {tour.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                Note <span className="optional">(optional)</span>
                <input name="description" placeholder="Add a short note" />
              </label>
            </ActionForm>
          </section>

          <section className="panel daily-summary-panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow">SPENDING SNAPSHOT</p>
                <h2>Daily overview</h2>
              </div>
              <span className="section-icon calendar-icon" aria-hidden="true">
                ↗
              </span>
            </div>
            <div className="spend-total">
              <span className="spend-total-amount">{money(dayTotal)}</span>
              <span className="spend-caption">
                Total spent on {dateLabel(selectedDate)}
              </span>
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
            </div>
            <p className="summary-footnote">
              {monthlyExpenses.length} expense
              {monthlyExpenses.length === 1 ? "" : "s"} across {daysInMonth}{" "}
              calendar days.
            </p>
          </section>
        </section>

        <section
          className="panel expense-trend-panel"
          aria-labelledby="expense-trend-title"
        >
          <div className="trend-heading">
            <div>
              <p className="eyebrow">MONTHLY ACTIVITY</p>
              <h2 id="expense-trend-title">Daily spending trend</h2>
              <p className="section-copy">
                Expenses recorded each day in{" "}
                {new Intl.DateTimeFormat("en", {
                  month: "long",
                  year: "numeric",
                }).format(new Date(`${monthStart}T12:00:00`))}
                .
              </p>
            </div>
            <span className="trend-legend">
              <span aria-hidden="true" /> Daily expenses
            </span>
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
                      aria-label={`${dateLabel(day.date)}: ${money(day.total)}`}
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

        <section className="panel expense-history-panel">
          <div className="history-heading">
            <div>
              <p className="eyebrow">EXPENSE MANAGEMENT</p>
              <h2>Daily expense log</h2>
              <p className="section-copy">
                {dailyExpenses.length} record
                {dailyExpenses.length === 1 ? "" : "s"} · {money(dayTotal)}{" "}
                total
              </p>
            </div>
            <form
              action="/dashboard/finance"
              method="get"
              className="date-filter"
            >
              <label htmlFor="expense-date">View date</label>
              <input
                id="expense-date"
                type="date"
                name="date"
                defaultValue={selectedDate}
              />
              <div className="date-filter-actions">
                <button className="btn btn-secondary" type="submit">
                  View day
                </button>
                {selectedDate !== today && (
                  <Link className="clear-filter" href="/dashboard/finance">
                    Today
                  </Link>
                )}
              </div>
            </form>
          </div>

          {dailyExpenses.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon" aria-hidden="true">
                $
              </span>
              <h3>No expenses for this day</h3>
              <p>Add your first expense above or choose another date.</p>
            </div>
          ) : (
            <div className="scroll">
              <table className="expense-table">
                <thead>
                  <tr>
                    <th>Expense</th>
                    <th>Tour</th>
                    <th>Added by</th>
                    <th className="num">Amount</th>
                    <th className="actions-heading">Manage</th>
                  </tr>
                </thead>
                <tbody>
                  {dailyExpenses.map((expense) => (
                    <tr key={expense.id}>
                      <td>
                        <span className="expense-category">
                          {expense.category}
                        </span>
                        {expense.description && (
                          <span className="expense-note">
                            {expense.description}
                          </span>
                        )}
                        <span className="expense-mobile-meta">
                          {dateLabel(expense.date)}
                        </span>
                      </td>
                      <td>
                        {expense.tour?.name ?? (
                          <span className="muted-cell">General</span>
                        )}
                      </td>
                      <td>
                        {expense.createdBy || (
                          <span className="muted-cell">—</span>
                        )}
                      </td>
                      <td className="num expense-amount">
                        −{money(expense.amount)}
                      </td>
                      <td className="expense-actions">
                        <details className="edit-expense">
                          <summary>Edit</summary>
                          <div className="edit-popover">
                            <ActionForm
                              action={updateTransaction.bind(null, expense.id)}
                              submit="Save changes"
                            >
                              <label>
                                Category
                                <input
                                  name="category"
                                  defaultValue={expense.category}
                                  minLength={2}
                                  required
                                />
                              </label>
                              <div className="grid">
                                <label>
                                  Amount
                                  <input
                                    name="amount"
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    defaultValue={expense.amount}
                                    required
                                  />
                                </label>
                                <label>
                                  Date
                                  <input
                                    name="date"
                                    type="date"
                                    defaultValue={expense.date}
                                    required
                                  />
                                </label>
                              </div>
                              <label>
                                Note
                                <input
                                  name="description"
                                  defaultValue={expense.description ?? ""}
                                />
                              </label>
                            </ActionForm>
                          </div>
                        </details>
                        {me.role === "admin" && (
                          <DeleteButton
                            action={deleteTransaction.bind(null, expense.id)}
                            what="this expense"
                          />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th colSpan={3}>Daily total</th>
                    <th className="num">{money(dayTotal)}</th>
                    <th />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </section>

        <section className="panel income-panel" id="income">
          <div className="income-record-grid">
            <details open>
              <summary className="income-toggle">
                Record income or another transaction
              </summary>
              <div className="income-content">
                <ActionForm
                  action={createTransaction}
                  submit="Save transaction"
                >
                  <div className="grid">
                    <label>
                      Type
                      <select name="type" defaultValue="income">
                        <option value="income">Income</option>
                      </select>
                    </label>
                    <label>
                      Category
                      <input
                        name="category"
                        required
                        placeholder="Tour fees, fuel, salaries"
                      />
                    </label>
                    <label>
                      Amount
                      <input
                        name="amount"
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                      />
                    </label>
                    <label>
                      Date
                      <input
                        name="date"
                        type="date"
                        defaultValue={today}
                        required
                      />
                    </label>
                  </div>
                  <label>
                    Description
                    <input name="description" />
                  </label>
                </ActionForm>
              </div>
            </details>
            <details className="income-manage">
              <summary className="income-toggle">Manage income</summary>
              <IncomeExportButtons incomes={incomes} />
              <div className="income-content">
                {incomes.length === 0 ? (
                  <p className="empty">No income transactions to manage yet.</p>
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
                                  <details className="income-edit">
                                    <summary>Edit</summary>
                                    <div className="income-edit-form">
                                      <ActionForm
                                        action={updateTransaction.bind(
                                          null,
                                          income.id,
                                        )}
                                        submit="Save changes"
                                      >
                                        <label>
                                          Category
                                          <input
                                            name="category"
                                            defaultValue={income.category}
                                            minLength={2}
                                            required
                                          />
                                        </label>
                                        <div className="grid">
                                          <label>
                                            Amount
                                            <input
                                              name="amount"
                                              type="number"
                                              step="0.01"
                                              min="0.01"
                                              defaultValue={income.amount}
                                              required
                                            />
                                          </label>
                                          <label>
                                            Date
                                            <input
                                              name="date"
                                              type="date"
                                              defaultValue={income.date}
                                              required
                                            />
                                          </label>
                                        </div>
                                        <label>
                                          Description
                                          <input
                                            name="description"
                                            defaultValue={
                                              income.description ?? ""
                                            }
                                          />
                                        </label>
                                      </ActionForm>
                                    </div>
                                  </details>
                                  {me.role === "admin" && (
                                    <DeleteButton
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
            </details>
          </div>
          <div className="income-overview">
            <div className="income-metrics">
              <section className="income-total-card" aria-label="Total income">
                <span>Total income</span>
                <strong>{money(summary.income)}</strong>
                <small>All recorded income</small>
              </section>
              <section className="income-total-card" aria-label="Average daily income">
                <span>Daily average income</span>
                <strong>{money(averageDailyIncome)}</strong>
                <small>
                  {incomeCalendarDays
                    ? `Across ${incomeCalendarDays} calendar ${incomeCalendarDays === 1 ? "day" : "days"} since first income`
                    : "No income recorded yet"}
                </small>
              </section>
              <section className="income-total-card" aria-label="Average monthly income">
                <span>Monthly average income</span>
                <strong>{money(averageMonthlyIncome)}</strong>
                <small>
                  {incomeCalendarMonths
                    ? `Across ${incomeCalendarMonths} calendar ${incomeCalendarMonths === 1 ? "month" : "months"} since first income`
                    : "No income recorded yet"}
                </small>
              </section>
              <section className="income-total-card" aria-label="Average annual income">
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
            >
              <div className="trend-heading">
                <div>
                  <p className="eyebrow">INCOME TREND</p>
                  <h2 id="income-monthly-title">Monthly income</h2>
                </div>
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
                        >
                          <title>
                            {`${new Intl.DateTimeFormat("en", {
                              month: "short",
                              year: "numeric",
                            }).format(
                              new Date(`${month}-01T12:00:00`),
                            )}: ${money(income)}`}
                          </title>
                        </circle>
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
              <div className="income-source-share">
                <div>
                  <p className="eyebrow">INCOME MIX</p>
                  <h3>Share by source</h3>
                  {incomeCategorySlices.length > 0 && (
                    <p className="income-source-insight">
                      Top source: <strong>{incomeCategorySlices[0].category}</strong>
                      {" "}({incomeCategorySlices[0].share.toFixed(1)}% of income)
                    </p>
                  )}
                </div>
                {incomeCategorySlices.length === 0 ? (
                  <p className="empty">No income sources to compare yet.</p>
                ) : (
                  <div className="income-source-chart">
                    <div
                      className="income-source-donut"
                      role="img"
                      aria-label={`Income by source: ${incomeCategorySlices
                        .map(({ category, share }) => `${category} ${share.toFixed(1)}%`)
                        .join(", ")}`}
                      style={{ background: incomeCategoryDonut }}
                    >
                      <span>
                        <strong>{money(incomeCategoryTotal)}</strong>
                        <small>Total</small>
                      </span>
                    </div>
                    <ul className="income-source-legend">
                      {incomeCategorySlices.map(({ category, total, share, color }) => (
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
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>
            <section
              className="income-category-panel"
              aria-labelledby="income-category-title"
            >
              <p className="eyebrow">INCOME SOURCES</p>
              <h2 id="income-category-title">Income by category</h2>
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
        </section>
        <section className="panel savings-placeholder" id="saving">
          <div>
            <p className="eyebrow">SAVINGS</p>
            <h2>Saving</h2>
            <p className="section-copy">
              Savings tracking is not available yet. This section is ready for a
              dedicated savings workflow.
            </p>
          </div>
        </section>
        <section className="panel savings-placeholder" id="social-activities">
          <div>
            <p className="eyebrow">COMMUNITY</p>
            <h2>Social activities</h2>
            <p className="section-copy">
              Social activity tracking is not available yet. This section is
              ready for a dedicated workflow.
            </p>
          </div>
        </section>
        <section className="panel savings-placeholder" id="investment">
          <div>
            <p className="eyebrow">INVESTMENTS</p>
            <h2>Investment</h2>
            <p className="section-copy">
              Investment tracking is not available yet. This section is ready
              for a dedicated workflow.
            </p>
          </div>
        </section>
        <section className="panel savings-placeholder" id="debt">
          <div>
            <p className="eyebrow">DEBT MANAGEMENT</p>
            <h2>Debt management</h2>
            <p className="section-copy">
              Use this area to manage outstanding balances, repayment plans, due
              dates, and payment history. Debt tracking is not available yet.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
