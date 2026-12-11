"use client";

import { useState } from "react";
import { GraphExpandButton } from "@/components/common/GraphExpandButton";

type DailySpend = { date: string; total: number; count: number };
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
const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
const linePath = (points: Point[]) =>
  points.map(({ x, y }, index) => `${index === 0 ? "M" : "L"} ${x} ${y}`).join(" ");

function chartPoint(x: number, y: number): Point {
  return {
    x: Number(x.toFixed(3)),
    y: Number(y.toFixed(3)),
  };
}

export function ExpenseActivityCharts({
  dailySpend,
  monthStart,
  monthTotal,
  monthIncome,
  availableBalance,
  monthSavings,
}: {
  dailySpend: DailySpend[];
  monthStart: string;
  monthTotal: number;
  monthIncome: number;
  availableBalance: number;
  monthSavings: number;
}) {
  const [activeDailyPoint, setActiveDailyPoint] = useState<{
    date: string;
    total: number;
    count: number;
    x: number;
    y: number;
  } | null>(null);
  const plotWidth = chart.width - chart.left - chart.right;
  const plotHeight = chart.height - chart.top - chart.bottom;
  const dailyMax = Math.max(1, ...dailySpend.map(({ total }) => total));
  const dailyPoints = dailySpend.map(({ total }, index) =>
    chartPoint(
      chart.left +
        (dailySpend.length > 1
          ? (index * plotWidth) / (dailySpend.length - 1)
          : plotWidth / 2),
      chart.top + plotHeight - (total / dailyMax) * plotHeight,
    ),
  );
  const expensePeak = Math.max(1, monthTotal);
  const monthName = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(new Date(`${monthStart}T00:00:00`));
  const columnHeight = monthTotal
    ? Math.max(5, (monthTotal / expensePeak) * 100)
    : 0;
  const financialMetrics = [
    {
      label: "Total income",
      value: monthIncome,
      className: "income",
    },
    {
      label: "Total expenses",
      value: monthTotal,
      className: "expense",
    },
    {
      label: "Available balance",
      value: availableBalance,
      className: availableBalance >= 0 ? "balance" : "deficit",
    },
    {
      label: "Monthly savings",
      value: monthSavings,
      className: "savings",
    },
  ];
  const financialMax = Math.max(
    1,
    ...financialMetrics.map(({ value }) => Math.abs(value)),
  );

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
        <div className="expense-insight-chart-scroll expense-daily-chart-scroll">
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
              <g
                key={dailySpend[index].date}
                className="expense-daily-data-point"
                tabIndex={0}
                aria-label={`${formatDate(dailySpend[index].date)}: ${formatMoney(dailySpend[index].total)} from ${dailySpend[index].count} expenses`}
                onPointerEnter={() =>
                  setActiveDailyPoint({
                    ...dailySpend[index],
                    x,
                    y,
                  })
                }
                onPointerLeave={() => setActiveDailyPoint(null)}
                onFocus={() =>
                  setActiveDailyPoint({
                    ...dailySpend[index],
                    x,
                    y,
                  })
                }
                onBlur={() => setActiveDailyPoint(null)}
              >
                <circle cx={x} cy={y} r="10" fill="transparent" />
                <circle
                  className="expense-daily-point"
                  cx={x}
                  cy={y}
                  r="3"
                />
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
          {activeDailyPoint && (
            <div
              className={`expense-chart-tooltip ${
                activeDailyPoint.y < chart.top + plotHeight * 0.35
                  ? "expense-chart-tooltip-below"
                  : ""
              }`}
              role="status"
              style={{
                left: `clamp(5.5rem, ${(activeDailyPoint.x / chart.width) * 100}%, calc(100% - 5.5rem))`,
                top: `${(activeDailyPoint.y / chart.height) * 100}%`,
              }}
            >
              <strong>{formatDate(activeDailyPoint.date)}</strong>
              <span>{formatMoney(activeDailyPoint.total)}</span>
              <small>
                {activeDailyPoint.count}{" "}
                {activeDailyPoint.count === 1 ? "expense" : "expenses"}
              </small>
            </div>
          )}
        </div>
      </article>

      <article className="expense-activity-card finance-kpi-comparison" data-expandable-graph>
        <header className="graph-card-heading">
          <div>
            <p className="eyebrow">MONTHLY KPI COMPARISON</p>
            <h3>Financial overview</h3>
            <p className="section-copy">Key values for {monthName}.</p>
          </div>
          <GraphExpandButton />
        </header>
        <div className="finance-kpi-chart" role="img" aria-label={`Financial KPI comparison for ${monthName}`}>
          {financialMetrics.map(({ label, value, className }) => (
            <div className={`finance-kpi-row ${className}`} key={label}>
              <div className="finance-kpi-row-heading">
                <span>{label}</span>
                <strong>{formatMoney(value)}</strong>
              </div>
              <div className="finance-kpi-track" title={`${label}: ${formatMoney(value)}`}>
                <span
                  style={{
                    width: `${Math.max(4, (Math.abs(value) / financialMax) * 100)}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
        <p className="finance-kpi-note">
          {availableBalance >= 0
            ? "Your available balance remains positive after expenses and savings."
            : "Expenses and savings currently exceed income for this month."}
        </p>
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
            title={`${monthName}: ${formatMoney(monthTotal)} in expenses`}
          >
            <div className="single-column-kpi-track">
              <span style={{ height: `${columnHeight}%` }} />
            </div>
            <span>
              {new Intl.DateTimeFormat("en-US", { month: "short" }).format(
                new Date(`${monthStart}T00:00:00`),
              )}
            </span>
          </div>
        </div>
      </article>
    </section>
  );
}
