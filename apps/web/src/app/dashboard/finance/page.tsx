import Link from 'next/link';
import { ActionForm } from '@/components/ActionForm';
import { DeleteButton } from '@/components/Buttons';
import { api, getMe, money } from '@/lib/api';
import type { Summary, Tour, Transaction } from '@/lib/types';
import { NavigationIcon } from '@/components/NavigationIcon';
import { createExpense, createTransaction, deleteTransaction, updateTransaction } from '../actions';

type SearchParams = Promise<{ date?: string }>;

function localDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function validDate(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00`);
  return !Number.isNaN(date.getTime()) && localDate(date) === value;
}

function dateLabel(value: string) {
  return new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
    .format(new Date(`${value}T12:00:00`));
}

export default async function FinancePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const today = localDate();
  const selectedDate = validDate(params.date) ? params.date! : today;
  const monthStart = `${selectedDate.slice(0, 7)}-01`;
  const monthEnd = localDate(new Date(
    Number(selectedDate.slice(0, 4)),
    Number(selectedDate.slice(5, 7)),
    0,
  ));
  const [me, summary, tours, dailyExpenses, monthlyExpenses] = await Promise.all([
    getMe(),
    api<Summary>('/finance/summary'),
    api<Tour[]>('/tours'),
    api<Transaction[]>(`/finance/transactions?type=expense&from=${selectedDate}&to=${selectedDate}`),
    api<Transaction[]>(`/finance/transactions?type=expense&from=${monthStart}&to=${monthEnd}`),
  ]);
  const dayTotal = dailyExpenses.reduce((total, expense) => total + Number(expense.amount), 0);
  const monthTotal = monthlyExpenses.reduce((total, expense) => total + Number(expense.amount), 0);
  const daysInMonth = Number(monthEnd.slice(-2));
  const dailyTrend = Array.from({ length: daysInMonth }, (_, index) => ({
    date: `${monthStart.slice(0, 7)}-${String(index + 1).padStart(2, '0')}`,
    total: 0,
  }));
  for (const expense of monthlyExpenses) {
    const dayIndex = Number(expense.date.slice(-2)) - 1;
    if (dayIndex >= 0 && dayIndex < dailyTrend.length) {
      dailyTrend[dayIndex].total += Number(expense.amount);
    }
  }
  const chartMax = Math.max(1, ...dailyTrend.map((day) => day.total));
  const chart = { width: 720, height: 240, left: 64, right: 12, top: 16, bottom: 36 };
  const plotWidth = chart.width - chart.left - chart.right;
  const plotHeight = chart.height - chart.top - chart.bottom;
  const barSlot = plotWidth / daysInMonth;
  const barWidth = Math.min(22, barSlot * 0.68);
  const monthAveragePerDay = monthTotal / daysInMonth;
  const formatChartAmount = (amount: number) => new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1,
  }).format(amount);

  return (
    <div className="finance-layout">
      <nav className="finance-sidenav" aria-label="Finance sections">
        <p className="finance-sidenav-title">Finance</p>
        <a href="#finance-overview"><NavigationIcon name="finance" />Finance overview</a>
        <a href="#income"><NavigationIcon name="income" />Income</a>
        <a href="#expense"><NavigationIcon name="expense" />Expense</a>
        <a href="#saving"><NavigationIcon name="saving" />Saving</a>
        <a href="#social-activities"><NavigationIcon name="social" />Social activities</a>
        <a href="#investment"><NavigationIcon name="investment" />Investment</a>
        <a href="#debt"><NavigationIcon name="debt" />Debt</a>
      </nav>
      <div className="finance-page">
        <header className="page-heading" id="finance-overview">
          <div>
            <p className="eyebrow">MONEY MANAGEMENT</p>
            <h1>Finance</h1>
            <p className="page-subtitle">A clear view of your cash flow and day-to-day spending.</p>
          </div>
          <span className="date-chip">{dateLabel(today)}</span>
        </header>

      <section className="stats finance-stats" aria-label="Financial overview">
        <div className="stat"><span className="stat-label">Total income</span><b className="good">{money(summary.income)}</b><span className="stat-note">All recorded income</span></div>
        <div className="stat"><span className="stat-label">Total expenses</span><b className="bad">{money(summary.expense)}</b><span className="stat-note">All recorded expenses</span></div>
        <div className="stat"><span className="stat-label">Available balance</span><b>{money(summary.balance)}</b><span className="stat-note">Income minus expenses</span></div>
        <div className="stat stat-highlight"><span className="stat-label">Spent today</span><b>{money(selectedDate === today ? dayTotal : 0)}</b><span className="stat-note">{selectedDate === today ? `${dailyExpenses.length} expense${dailyExpenses.length === 1 ? '' : 's'} today` : 'Today'}</span></div>
      </section>

      <section className="finance-columns">
        <section className="panel expense-form-panel" id="expense">
          <div className="section-heading">
            <div>
              <p className="eyebrow">QUICK ENTRY</p>
              <h2>Record an expense</h2>
            </div>
            <span className="section-icon" aria-hidden="true">$</span>
          </div>
          <p className="section-copy">Log a payment and keep your daily spending up to date.</p>
          <ActionForm action={createExpense} submit="Add expense">
            <div className="grid">
              <label>Category
                <input name="category" list="expense-categories" placeholder="e.g. Fuel" minLength={2} required />
                <datalist id="expense-categories">
                  <option value="Fuel" /><option value="Food & meals" /><option value="Transport" />
                  <option value="Accommodation" /><option value="Supplies" /><option value="Salaries" />
                  <option value="Maintenance" /><option value="Other" />
                </datalist>
              </label>
              <label>Amount
                <span className="amount-input"><span aria-hidden="true">$</span><input name="amount" type="number" step="0.01" min="0.01" placeholder="0.00" required /></span>
              </label>
              <label>Date<input name="date" type="date" defaultValue={selectedDate} required /></label>
              <label>Tour <span className="optional">(optional)</span>
                <select name="tourId" defaultValue="">
                  <option value="">General expense</option>
                  {tours.map((tour) => <option key={tour.id} value={tour.id}>{tour.name}</option>)}
                </select>
              </label>
            </div>
            <label>Note <span className="optional">(optional)</span><input name="description" placeholder="Add a short note" /></label>
          </ActionForm>
        </section>

        <section className="panel daily-summary-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">SPENDING SNAPSHOT</p>
              <h2>Daily overview</h2>
            </div>
            <span className="section-icon calendar-icon" aria-hidden="true">↗</span>
          </div>
          <div className="spend-total">
            <span className="spend-total-amount">{money(dayTotal)}</span>
            <span className="spend-caption">Total spent on {dateLabel(selectedDate)}</span>
          </div>
          <div className="summary-metrics">
            <div className="summary-metric">
              <span>Expenses recorded</span>
              <strong>{dailyExpenses.length}</strong>
            </div>
            <div className="summary-metric">
              <span>Average per expense</span>
              <strong>{dailyExpenses.length ? money(dayTotal / dailyExpenses.length) : '—'}</strong>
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
          <p className="summary-footnote">{monthlyExpenses.length} expense{monthlyExpenses.length === 1 ? '' : 's'} across {daysInMonth} calendar days.</p>
        </section>
      </section>

      <section className="panel expense-trend-panel" aria-labelledby="expense-trend-title">
        <div className="trend-heading">
          <div>
            <p className="eyebrow">MONTHLY ACTIVITY</p>
            <h2 id="expense-trend-title">Daily spending trend</h2>
            <p className="section-copy">Expenses recorded each day in {new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(new Date(`${monthStart}T12:00:00`))}.</p>
          </div>
          <span className="trend-legend"><span aria-hidden="true" /> Daily expenses</span>
        </div>
        <div className="trend-chart-scroll">
          <svg
            className="trend-chart"
            viewBox={`0 0 ${chart.width} ${chart.height}`}
            role="img"
            aria-labelledby="expense-trend-title"
            aria-describedby="expense-trend-description"
          >
            <desc id="expense-trend-description">Bar chart showing total expenses for each day of the selected month. The selected date is highlighted.</desc>
            {[0, 1, 2, 3].map((tick) => {
              const y = chart.top + (plotHeight * tick) / 3;
              const value = chartMax * (1 - tick / 3);
              return (
                <g key={tick} className="trend-gridline">
                  <line x1={chart.left} x2={chart.width - chart.right} y1={y} y2={y} />
                  <text x={chart.left - 10} y={y + 4} textAnchor="end">{formatChartAmount(value)}</text>
                </g>
              );
            })}
            {dailyTrend.map((day, index) => {
              const height = (day.total / chartMax) * plotHeight;
              const x = chart.left + index * barSlot + (barSlot - barWidth) / 2;
              const y = chart.top + plotHeight - height;
              return (
                <g key={day.date}>
                  <rect
                    className={day.date === selectedDate ? 'trend-bar selected' : 'trend-bar'}
                    x={x}
                    y={y}
                    width={barWidth}
                    height={height}
                    rx={Math.min(4, barWidth / 3)}
                    aria-label={`${dateLabel(day.date)}: ${money(day.total)}`}
                  />
                  {(index % 5 === 0 || index === daysInMonth - 1) && (
                    <text
                      className={day.date === selectedDate ? 'trend-day selected' : 'trend-day'}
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
            <p className="section-copy">{dailyExpenses.length} record{dailyExpenses.length === 1 ? '' : 's'} · {money(dayTotal)} total</p>
          </div>
          <form action="/dashboard/finance" method="get" className="date-filter">
            <label htmlFor="expense-date">View date</label>
            <input id="expense-date" type="date" name="date" defaultValue={selectedDate} />
            <div className="date-filter-actions">
              <button className="btn btn-secondary" type="submit">View day</button>
              {selectedDate !== today && <Link className="clear-filter" href="/dashboard/finance">Today</Link>}
            </div>
          </form>
        </div>

        {dailyExpenses.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon" aria-hidden="true">$</span>
            <h3>No expenses for this day</h3>
            <p>Add your first expense above or choose another date.</p>
          </div>
        ) : (
          <div className="scroll">
            <table className="expense-table">
              <thead><tr><th>Expense</th><th>Tour</th><th>Added by</th><th className="num">Amount</th><th className="actions-heading">Manage</th></tr></thead>
              <tbody>{dailyExpenses.map((expense) => (
                <tr key={expense.id}>
                  <td>
                    <span className="expense-category">{expense.category}</span>
                    {expense.description && <span className="expense-note">{expense.description}</span>}
                    <span className="expense-mobile-meta">{dateLabel(expense.date)}</span>
                  </td>
                  <td>{expense.tour?.name ?? <span className="muted-cell">General</span>}</td>
                  <td>{expense.createdBy || <span className="muted-cell">—</span>}</td>
                  <td className="num expense-amount">−{money(expense.amount)}</td>
                  <td className="expense-actions">
                    <details className="edit-expense">
                      <summary>Edit</summary>
                      <div className="edit-popover">
                        <ActionForm action={updateTransaction.bind(null, expense.id)} submit="Save changes">
                          <label>Category<input name="category" defaultValue={expense.category} minLength={2} required /></label>
                          <div className="grid">
                            <label>Amount<input name="amount" type="number" step="0.01" min="0.01" defaultValue={expense.amount} required /></label>
                            <label>Date<input name="date" type="date" defaultValue={expense.date} required /></label>
                          </div>
                          <label>Note<input name="description" defaultValue={expense.description ?? ''} /></label>
                        </ActionForm>
                      </div>
                    </details>
                    {me.role === 'admin' && <DeleteButton action={deleteTransaction.bind(null, expense.id)} what="this expense" />}
                  </td>
                </tr>
              ))}</tbody>
              <tfoot><tr><th colSpan={3}>Daily total</th><th className="num">{money(dayTotal)}</th><th /></tr></tfoot>
            </table>
          </div>
        )}
      </section>

      <section className="panel income-panel" id="income">
        <details open>
          <summary className="income-toggle">Record income or another transaction</summary>
          <div className="income-content">
            <ActionForm action={createTransaction} submit="Save transaction">
              <div className="grid">
                <label>Type<select name="type" defaultValue="income"><option value="income">Income</option><option value="expense">Expense</option></select></label>
                <label>Category<input name="category" required placeholder="Tour fees, fuel, salaries" /></label>
                <label>Amount<input name="amount" type="number" step="0.01" min="0.01" required /></label>
                <label>Date<input name="date" type="date" defaultValue={today} required /></label>
                <label>Tour (optional)
                  <select name="tourId" defaultValue="">
                    <option value="">Not linked to a tour</option>
                    {tours.map((tour) => <option key={tour.id} value={tour.id}>{tour.name}</option>)}
                  </select>
                </label>
              </div>
              <label>Description<input name="description" /></label>
            </ActionForm>
          </div>
        </details>
      </section>
      <section className="panel savings-placeholder" id="saving">
        <div>
          <p className="eyebrow">SAVINGS</p>
          <h2>Saving</h2>
          <p className="section-copy">Savings tracking is not available yet. This section is ready for a dedicated savings workflow.</p>
        </div>
      </section>
      <section className="panel savings-placeholder" id="social-activities">
        <div>
          <p className="eyebrow">COMMUNITY</p>
          <h2>Social activities</h2>
          <p className="section-copy">Social activity tracking is not available yet. This section is ready for a dedicated workflow.</p>
        </div>
      </section>
      <section className="panel savings-placeholder" id="investment">
        <div>
          <p className="eyebrow">INVESTMENTS</p>
          <h2>Investment</h2>
          <p className="section-copy">Investment tracking is not available yet. This section is ready for a dedicated workflow.</p>
        </div>
      </section>
      <section className="panel savings-placeholder" id="debt">
        <div>
          <p className="eyebrow">DEBT MANAGEMENT</p>
          <h2>Debt management</h2>
          <p className="section-copy">Use this area to manage outstanding balances, repayment plans, due dates, and payment history. Debt tracking is not available yet.</p>
        </div>
      </section>
      </div>
    </div>
  );
}
