import { GraphExpandButton } from "@/components/common/GraphExpandButton";

type DailySpend = { date: string; total: number; count: number };
type MonthlyMetric = { month: string; income: number; expense: number };
type Point = { x: number; y: number };

const chart = { width: 720, height: 240, left: 64, right: 16, top: 20, bottom: 34 };
const formatMoney = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "ETB",
    maximumFractionDigits: 2,
  }).format(value);
const formatAxisAmount = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "ETB",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
const linePath = (points: Point[]) =>
  points.map(({ x, y }, index) => `${index === 0 ? "M" : "L"} ${x} ${y}`).join(" ");

function monthLabel(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    timeZone: "UTC",
  }).format(
    new Date(`${value}-01T00:00:00Z`),
  );
}

function fullMonthLabel(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}-01T00:00:00Z`));
}

export function ExpenseActivityCharts({
  dailySpend,
  monthlyMetrics,
  monthStart,
  monthTotal,
}: {
  dailySpend: DailySpend[];
  monthlyMetrics: MonthlyMetric[];
  monthStart: string;
  monthTotal: number;
}) {
  const plotWidth = chart.width - chart.left - chart.right;
  const plotHeight = chart.height - chart.top - chart.bottom;
  const dailyMax = Math.max(1, ...dailySpend.map(({ total }) => total));
  const dailyPoints = dailySpend.map(({ total }, index) => ({
    x:
      chart.left +
      (dailySpend.length > 1
        ? (index * plotWidth) / (dailySpend.length - 1)
        : plotWidth / 2),
    y: chart.top + plotHeight - (total / dailyMax) * plotHeight,
  }));
  const monthlySeries = monthlyMetrics.slice(-12);
  const monthlyMax = Math.max(
    1,
    ...monthlySeries.flatMap(({ income, expense }) => [income, expense]),
  );
  const monthlyPoints = monthlySeries.map(({ month, income, expense }, index) => {
    const x =
      chart.left +
      (monthlySeries.length > 1
        ? (index * plotWidth) / (monthlySeries.length - 1)
        : plotWidth / 2);
    return {
      month,
      income,
      expense,
      x,
      incomeY: chart.top + plotHeight - (income / monthlyMax) * plotHeight,
      expenseY: chart.top + plotHeight - (expense / monthlyMax) * plotHeight,
    };
  });
  const incomePath = linePath(
    monthlyPoints.map(({ x, incomeY }) => ({ x, y: incomeY })),
  );
  const expensePath = linePath(
    monthlyPoints.map(({ x, expenseY }) => ({ x, y: expenseY })),
  );
  const expensePeak = Math.max(
    1,
    monthTotal,
    ...monthlySeries.map(({ expense }) => expense),
  );
  const monthName = new Intl.DateTimeFormat("en", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${monthStart}T00:00:00Z`));
  const columnHeight = monthTotal
    ? Math.max(5, (monthTotal / expensePeak) * 100)
    : 0;
  const monthLabelInterval = Math.max(1, Math.ceil(monthlySeries.length / 6));

  return (
    <section className="expense-activity-grid" aria-label="Monthly expense charts">
      <article className="expense-activity-card" data-expandable-graph>
        <header className="graph-card-heading">
          <div>
            <p className="eyebrow">LINE GRAPH</p>
            <h3>Daily expenses</h3>
            <p className="section-copy">Spending by day in {monthName}.</p>
          </div>
          <GraphExpandButton />
        </header>
        <div className="expense-insight-chart-scroll">
          <svg
            className="expense-insight-chart"
            viewBox={`0 0 ${chart.width} ${chart.height}`}
            role="img"
            aria-label={`Daily expenses for ${monthName}`}
            aria-describedby="daily-expense-line-description"
          >
            <desc id="daily-expense-line-description">
              Daily expense totals for {monthName}.
            </desc>
            {[0, 1, 2].map((tick) => {
              const y = chart.top + (plotHeight * tick) / 2;
              const value = dailyMax * (1 - tick / 2);
              return (
                <g key={tick} className="expense-insight-gridline">
                  <line
                    x1={chart.left}
                    x2={chart.width - chart.right}
                    y1={y}
                    y2={y}
                  />
                  <text x={chart.left - 8} y={y + 4} textAnchor="end">
                    {formatAxisAmount(value)}
                  </text>
                </g>
              );
            })}
            <path className="expense-daily-line" d={linePath(dailyPoints)} />
            {dailyPoints.map(({ x, y }, index) => (
              <g key={dailySpend[index].date}>
                <circle
                  className="expense-daily-point"
                  cx={x}
                  cy={y}
                  r="3"
                  aria-label={`${dailySpend[index].date}: ${formatMoney(dailySpend[index].total)} from ${dailySpend[index].count} expenses`}
                >
                  <title>
                    {new Intl.DateTimeFormat("en", {
                      dateStyle: "full",
                      timeZone: "UTC",
                    }).format(
                      new Date(`${dailySpend[index].date}T00:00:00Z`),
                    )}
                    : {formatMoney(dailySpend[index].total)} from{" "}
                    {dailySpend[index].count} expenses
                  </title>
                </circle>
                {(index % 5 === 0 || index === dailyPoints.length - 1) && (
                  <text
                    className="expense-insight-label"
                    x={x}
                    y={chart.height - 8}
                    textAnchor="middle"
                  >
                    {Number(dailySpend[index].date.slice(-2))}
                  </text>
                )}
              </g>
            ))}
          </svg>
        </div>
      </article>

      <article className="expense-activity-card" data-expandable-graph>
        <header className="graph-card-heading">
          <div>
            <p className="eyebrow">MULTIPLE KPI SERIES</p>
            <h3>Income vs. expenses</h3>
            <p className="section-copy">Monthly totals across recent months.</p>
          </div>
          <GraphExpandButton />
        </header>
        {monthlySeries.length ? (
          <>
            <div className="expense-series-legend" aria-label="Chart series">
              <span><i className="income-series-swatch" /> Income</span>
              <span><i className="expense-series-swatch" /> Expenses</span>
            </div>
            <div className="expense-insight-chart-scroll">
              <svg
                className="expense-insight-chart"
                viewBox={`0 0 ${chart.width} ${chart.height}`}
                role="img"
                aria-labelledby="monthly-kpi-title monthly-kpi-description"
              >
                <title id="monthly-kpi-title">Monthly income and expense series</title>
                <desc id="monthly-kpi-description">
                  Comparison of income and expenses across recent months.
                </desc>
                {[0, 1, 2].map((tick) => {
                  const y = chart.top + (plotHeight * tick) / 2;
                  const value = monthlyMax * (1 - tick / 2);
                  return (
                    <g key={tick} className="expense-insight-gridline">
                      <line
                        x1={chart.left}
                        x2={chart.width - chart.right}
                        y1={y}
                        y2={y}
                      />
                      <text x={chart.left - 8} y={y + 4} textAnchor="end">
                        {formatAxisAmount(value)}
                      </text>
                    </g>
                  );
                })}
                <path className="expense-income-line" d={incomePath} />
                <path className="expense-monthly-line" d={expensePath} />
                {monthlyPoints.map(
                  ({ month, income, expense, x, incomeY, expenseY }, index) => (
                    <g key={month}>
                      <circle
                        className="expense-income-point"
                        cx={x}
                        cy={incomeY}
                        r="3"
                        tabIndex={0}
                        aria-label={`${fullMonthLabel(month)} — Income: ${formatMoney(income)}`}
                      >
                        <title>
                          {fullMonthLabel(month)} — Income: {formatMoney(income)}
                        </title>
                      </circle>
                      <circle
                        className="expense-monthly-point"
                        cx={x}
                        cy={expenseY}
                        r="3"
                        tabIndex={0}
                        aria-label={`${fullMonthLabel(month)} — Expenses: ${formatMoney(expense)}`}
                      >
                        <title>
                          {fullMonthLabel(month)} — Expenses: {formatMoney(expense)}
                        </title>
                      </circle>
                      {(index % monthLabelInterval === 0 ||
                        index === monthlyPoints.length - 1) && (
                        <text
                          className="expense-insight-label"
                          x={x}
                          y={chart.height - 8}
                          textAnchor="middle"
                        >
                          {monthLabel(month)}
                        </text>
                      )}
                    </g>
                  ),
                )}
              </svg>
            </div>
          </>
        ) : (
          <p className="empty">Monthly totals will appear after transactions are recorded.</p>
        )}
      </article>

      <article
        className="expense-activity-card single-column-kpi-card"
        data-expandable-graph
      >
        <header className="graph-card-heading">
          <div>
            <p className="eyebrow">SINGLE COLUMN KPI</p>
            <h3>Monthly spending</h3>
          </div>
          <GraphExpandButton />
        </header>
        <div className="single-column-kpi">
          <div className="single-column-kpi-value">
            <span>Expenses in {monthName}</span>
            <strong>{formatMoney(monthTotal)}</strong>
            <small>
              Compared with a recent monthly high of {formatMoney(expensePeak)}.
            </small>
          </div>
          <div
            className="single-column-kpi-chart"
            role="img"
            aria-label={`${monthName} expenses: ${formatMoney(monthTotal)}`}
          >
            <div className="single-column-kpi-track">
              <span style={{ height: `${columnHeight}%` }} />
            </div>
            <span>{monthLabel(monthStart.slice(0, 7))}</span>
          </div>
        </div>
      </article>
    </section>
  );
}
