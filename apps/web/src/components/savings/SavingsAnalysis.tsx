"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  updateSavingsContributionMonth,
  updateSavingsContributionYear,
} from "@/app/dashboard/actions";
import { ActionForm } from "@/components/common/ActionForm";
import { EditDialogContext } from "@/components/common/EditDialogContext";
import { CurrentPasswordField } from "@/components/common/CurrentPasswordField";
import { CurrencyInput } from "@/components/common/CurrencyInput";
import { GraphExpandButton } from "@/components/common/GraphExpandButton";
import { NavigationIcon } from "@/components/common/NavigationIcon";
import { SavingsAccountLogo } from "@/components/savings/SavingsAccountLogo";
import type {
  SavingsContributionMonth,
  SavingsGoal,
} from "@app/types";

type Period = "month" | "year";
type PeriodLabel = { key: string; label: string };
type Account = Pick<
  SavingsGoal,
  "id" | "name" | "logoMimeType" | "logoFit" | "logoScale"
>;
type AccountTotals = Account & { values: number[]; total: number };

const periods: { id: Period; label: string }[] = [
  { id: "month", label: "Monthly" },
  { id: "year", label: "Annual" },
];
const colors = [
  "#2563eb",
  "#ea580c",
  "#0d9488",
  "#7c3aed",
  "#dc2626",
  "#ca8a04",
  "#0891b2",
  "#db2777",
  "#16a34a",
  "#9333ea",
  "#0284c7",
  "#b45309",
];
const chart = { height: 280, left: 70, right: 18, top: 18, bottom: 42 };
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

function periodLabels(
  period: Period,
  currentDate: string,
  selectedYears: number[],
): PeriodLabel[] {
  const [year, month] = currentDate.slice(0, 7).split("-").map(Number);
  if (period === "year") {
    return selectedYears.map((selectedYear) => ({
      key: String(selectedYear),
      label: String(selectedYear),
    }));
  }
  const count = 12;

  return Array.from({ length: count }, (_, index) => {
    const offset = index - count + 1;
    const date = new Date(Date.UTC(year, month - 1 + offset, 1));
    return {
      key: `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`,
      label: new Intl.DateTimeFormat("en", {
        month: "short",
        year: "2-digit",
        timeZone: "UTC",
      }).format(date),
    };
  });
}

function contributionPeriod(month: string, period: Period) {
  const [year] = month.split("-").map(Number);
  if (period === "month") return month;
  return String(year);
}

export function SavingsAnalysis({
  accounts,
  contributions,
  currentDate,
}: {
  accounts: Account[];
  contributions: SavingsContributionMonth[];
  currentDate: string;
}) {
  const router = useRouter();
  const editDialogRef = useRef<HTMLDialogElement>(null);
  const [chartsMounted, setChartsMounted] = useState(false);
  const [editingContribution, setEditingContribution] = useState<{
    accountId: number;
    accountName: string;
    editPeriod: "month" | "year";
    periodValue: string;
    periodLabel: string;
    amount: number;
  } | null>(null);
  const closeEditDialog = useCallback(() => {
    editDialogRef.current?.close();
    setEditingContribution(null);
  }, []);
  const handleEditSuccess = useCallback(() => {
    closeEditDialog();
    router.refresh();
  }, [closeEditDialog, router]);
  useEffect(() => {
    if (editingContribution && !editDialogRef.current?.open) {
      editDialogRef.current?.showModal();
    }
  }, [editingContribution]);
  useEffect(() => {
    setChartsMounted(true);
  }, []);
  const [period, setPeriod] = useState<Period>("month");
  const currentYear = Number(currentDate.slice(0, 4));
  const [selectedYears, setSelectedYears] = useState<number[]>(() => {
    const years = new Set<number>([currentYear]);
    for (const contribution of contributions) {
      const year = Number(contribution.month.slice(0, 4));
      if (Number.isInteger(year) && year >= 1000 && year <= 9998) years.add(year);
    }
    return [...years].sort((a, b) => a - b);
  });
  const [yearToAdd, setYearToAdd] = useState("");
  useEffect(() => {
    const dataYears = contributions
      .map(({ month }) => Number(month.slice(0, 4)))
      .filter((year) => Number.isInteger(year) && year >= 1000 && year <= 9998);
    setSelectedYears((current) => {
      const next = [...new Set([...current, ...dataYears])].sort((a, b) => a - b);
      return current.length === next.length && current.every((year, index) => year === next[index])
        ? current
        : next;
    });
  }, [contributions]);
  const canAddYear =
    /^\d{4}$/.test(yearToAdd)
    && Number(yearToAdd) >= 1000
    && Number(yearToAdd) <= 9998
    && !selectedYears.includes(Number(yearToAdd));
  const labels = useMemo(
    () => periodLabels(period, currentDate, selectedYears),
    [period, currentDate, selectedYears],
  );
  const accountTotals = useMemo(() => {
    const labelIndex = new Map(labels.map(({ key }, index) => [key, index]));
    const accountValues = new Map(
      accounts.map((account) => [account.id, Array(labels.length).fill(0)]),
    );

    for (const contribution of contributions) {
      if (period !== "year" && contribution.datePrecision === "year") continue;
      const account = accountValues.get(contribution.accountId);
      const index = labelIndex.get(
        contributionPeriod(contribution.month, period),
      );
      if (account && index !== undefined) account[index] += contribution.amount;
    }

    return accounts.map((account): AccountTotals => {
      const values = accountValues.get(account.id)!;
      return {
        ...account,
        values,
        total: values.reduce((total, amount) => total + amount, 0),
      };
    });
  }, [accounts, contributions, labels, period]);
  const periodTotals = labels.map((_, index) =>
    accountTotals.reduce((total, account) => total + account.values[index], 0),
  );
  const totalAcrossPeriods = periodTotals.reduce(
    (total, amount) => total + amount,
    0,
  );
  const averagePeriodTotal = labels.length
    ? totalAcrossPeriods / labels.length
    : 0;
  const peakPeriodIndex = periodTotals.reduce(
    (peakIndex, amount, index) =>
      amount > periodTotals[peakIndex] ? index : peakIndex,
    0,
  );
  const peakPeriod = labels[peakPeriodIndex];
  const contributingAccountCount = accountTotals.filter(
    (account) => account.total !== 0,
  ).length;
  const positiveAccountTotal = accountTotals.reduce(
    (total, account) => total + Math.max(account.total, 0),
    0,
  );
  const pieRadius = 62;
  const pieCircumference = 2 * Math.PI * pieRadius;
  let nextPieOffset = 0;
  const pieSlices = accountTotals
    .map((account, index) => {
      const share = positiveAccountTotal > 0
        ? Math.max(account.total, 0) / positiveAccountTotal
        : 0;
      const offset = nextPieOffset;
      nextPieOffset += share * pieCircumference;
      const segmentLength = share * pieCircumference;
      const angle =
        -90 +
        ((offset + segmentLength / 2) / pieCircumference) * 360;
      return {
        account,
        color: colors[index % colors.length],
        share,
        offset,
        angle,
      };
    })
    .filter(({ share }) => share > 0);
  const lineChart = {
    width: Math.max(720, labels.length * 100),
    height: 260,
    left: 64,
    right: 20,
    top: 20,
    bottom: 42,
  };
  const linePlotWidth = lineChart.width - lineChart.left - lineChart.right;
  const linePlotHeight = lineChart.height - lineChart.top - lineChart.bottom;
  const lineMinimum = Math.min(0, ...periodTotals);
  const lineMaximum = Math.max(0, ...periodTotals);
  const lineRange = lineMaximum - lineMinimum || 1;
  const lineZeroY =
    lineChart.top +
    linePlotHeight -
    ((0 - lineMinimum) / lineRange) * linePlotHeight;
  const linePoints = periodTotals.map((amount, index) => {
    const x = lineChart.left + (
      labels.length > 1 ? (index / (labels.length - 1)) * linePlotWidth : linePlotWidth / 2
    );
    const y =
      lineChart.top +
      linePlotHeight -
      ((amount - lineMinimum) / lineRange) * linePlotHeight;
    return { x, y, amount };
  });
  const linePath = linePoints
    .map(({ x, y }, index) => `${index === 0 ? "M" : "L"} ${x} ${y}`)
    .join(" ");
  const lineAreaPath = linePoints.length
    ? `${linePath} L ${linePoints[linePoints.length - 1].x} ${
        lineZeroY
      } L ${linePoints[0].x} ${lineZeroY} Z`
    : "";
  const hasContributions = [...periodTotals, ...accountTotals.flatMap((account) => account.values)]
    .some((amount) => amount !== 0);
  const plotWidth = Math.max(
    720,
    labels.length * Math.max(58, accounts.length * 13),
  );
  const plotHeight = chart.height - chart.top - chart.bottom;
  const chartMinimum = Math.min(0, ...periodTotals, ...accountTotals.flatMap((account) => account.values));
  const chartMaximum = Math.max(0, ...periodTotals, ...accountTotals.flatMap((account) => account.values));
  const chartRange = chartMaximum - chartMinimum || 1;
  const chartZeroY =
    chart.top +
    plotHeight -
    ((0 - chartMinimum) / chartRange) * plotHeight;
  const slotWidth = (plotWidth - chart.left - chart.right) / labels.length;
  const groupWidth = slotWidth * 0.78;
  const barWidth = accounts.length
    ? Math.min(22, Math.max(3, groupWidth / accounts.length - 2))
    : 0;
  const activePeriod = periods.find((item) => item.id === period)!;

  return (
    <section
      className="mt-8 rounded-xl border border-[var(--line)] p-4 sm:p-5"
      aria-labelledby="savings-contribution-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h4 id="savings-contribution-heading" className="font-semibold">
            Account contributions over time
          </h4>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Compare deposits across all accounts. History starts with the first
            contribution recorded here.
          </p>
        </div>
        <div
          className="flex rounded-lg border border-[var(--line)] p-1"
          role="group"
          aria-label="Savings analysis period"
        >
          {periods.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={period === item.id}
              onClick={() => setPeriod(item.id)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                period === item.id
                  ? "bg-[var(--primary)] text-white"
                  : "text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {period === "year" && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <label className="text-sm font-medium" htmlFor="savings-analysis-add-year">
            Add year
          </label>
          <input
            id="savings-analysis-add-year"
            className="min-h-9 w-28 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2 text-sm text-[var(--ink)]"
            type="number"
            min={1000}
            max={9998}
            step={1}
            value={yearToAdd}
            onChange={(event) => setYearToAdd(event.currentTarget.value)}
          />
          <button
            type="button"
            disabled={!canAddYear}
            onClick={() => {
              if (!canAddYear) return;
              setSelectedYears((current) =>
                [...new Set([...current, Number(yearToAdd)])].sort((a, b) => a - b),
              );
              setYearToAdd("");
            }}
            className="min-h-9 rounded-lg border border-[var(--line)] px-3 text-sm font-medium text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Add
          </button>
          {selectedYears.map((year) => (
            <button
              key={year}
              type="button"
              disabled={selectedYears.length === 1}
              aria-label={`Remove ${year} from annual comparison`}
              onClick={() =>
                setSelectedYears((current) =>
                  current.filter((selectedYear) => selectedYear !== year),
                )
              }
              className="rounded-full border border-[var(--line)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {year} <span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
      )}

      {accounts.length === 0 ? (
        <p className="mt-5 rounded-lg border border-dashed border-[var(--line)] p-5 text-center text-sm text-[var(--muted)]">
          Add a savings account to compare contributions.
        </p>
      ) : (
        <>
          <section className="mt-5" aria-labelledby="savings-all-account-kpi-heading">
            <h5
              id="savings-all-account-kpi-heading"
              className="mb-3 text-sm font-semibold"
            >
              All-account KPIs
            </h5>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <article className="rounded-lg border border-[var(--line)] p-4">
                <p className="text-sm text-[var(--muted)]">Period total</p>
                <p className="mt-1 text-xl font-semibold text-[var(--ink)]">
                  {formatMoney(totalAcrossPeriods)}
                </p>
              </article>
              <article className="rounded-lg border border-[var(--line)] p-4">
                <p className="text-sm text-[var(--muted)]">
                  {period === "month" ? "Average per month" : "Average per year"}
                </p>
                <p className="mt-1 text-xl font-semibold text-[var(--ink)]">
                  {formatMoney(averagePeriodTotal)}
                </p>
              </article>
              <article className="rounded-lg border border-[var(--line)] p-4">
                <p className="text-sm text-[var(--muted)]">Highest period</p>
                <p className="mt-1 text-xl font-semibold text-[var(--ink)]">
                  {formatMoney(periodTotals[peakPeriodIndex] ?? 0)}
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {peakPeriod?.label ?? "No period"}
                </p>
              </article>
              <article className="rounded-lg border border-[var(--line)] p-4">
                <p className="text-sm text-[var(--muted)]">
                  Accounts with contributions
                </p>
                <p className="mt-1 text-xl font-semibold text-[var(--ink)]">
                  {contributingAccountCount} of {accounts.length}
                </p>
              </article>
            </div>
          </section>

          <div
            className="graph-chart-panel mt-3 rounded-lg border border-[var(--line)] p-3"
            data-expandable-graph
          >
            <div className="graph-card-heading mb-2">
              <h5 className="font-semibold">Contribution totals</h5>
              <GraphExpandButton />
            </div>
            <div className="overflow-x-auto">
              {!chartsMounted ? (
                <div
                  className="h-[280px] min-w-[720px]"
                  aria-hidden="true"
                />
              ) : hasContributions ? (
                <div>
                  <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 px-2">
                    {accountTotals
                      .filter((account) => account.values.some((amount) => amount > 0))
                      .map((account) => {
                        const accountIndex = accountTotals.findIndex(
                          ({ id }) => id === account.id,
                        );
                        const accountColor =
                          colors[accountIndex % colors.length];
                        return (
                          <span
                            key={account.id}
                            className="inline-flex items-center gap-2 rounded-lg px-2 py-1 text-xs font-medium text-[var(--ink)]"
                            style={{
                              backgroundColor: accountColor,
                              color: "#ffffff",
                            }}
                          >
                            <span className="rounded-md bg-white p-0.5">
                              <SavingsAccountLogo
                                accountId={account.id}
                                name={account.name}
                                hasLogo={Boolean(account.logoMimeType)}
                                fit={account.logoFit ?? "contain"}
                                scale={account.logoScale ?? "normal"}
                                size="small"
                              />
                            </span>
                            {account.name}
                          </span>
                        );
                      })}
                  </div>
                  <svg
                    className="block h-auto w-full"
                    style={{ minWidth: `${plotWidth}px` }}
                    viewBox={`0 0 ${plotWidth} ${chart.height}`}
                    role="img"
                    aria-labelledby="savings-chart-title savings-chart-description"
                  >
                <title id="savings-chart-title">
                  Savings deposits by account, {activePeriod.label.toLowerCase()}
                </title>
                <desc id="savings-chart-description">
                  Grouped bar chart comparing each account&apos;s contributions
                  {period === "year"
                    ? ` for ${labels.map(({ label }) => label).join(", ")}.`
                    : ` over the last ${labels.length} months.`}
                </desc>
                {[0, 1, 2, 3, 4].map((tick) => {
                  const y = chart.top + (plotHeight * tick) / 4;
                  const value = chartMaximum - (chartRange * tick) / 4;
                  return (
                    <g key={tick}>
                      <line
                        x1={chart.left}
                        x2={plotWidth - chart.right}
                        y1={y}
                        y2={y}
                        stroke="var(--line)"
                        strokeDasharray="3 5"
                      />
                      <text
                        x={chart.left - 8}
                        y={y + 4}
                        textAnchor="end"
                        fill="var(--muted)"
                        fontSize="11"
                      >
                        {formatAxisAmount(value)}
                      </text>
                    </g>
                  );
                })}
                {labels.map(({ key, label }, periodIndex) => {
                  const groupStart =
                    chart.left +
                    periodIndex * slotWidth +
                    (slotWidth - groupWidth) / 2;
                  return (
                    <g key={key}>
                      {accountTotals.map((account, accountIndex) => {
                        const amount = account.values[periodIndex];
                        const barHeight = (Math.abs(amount) / chartRange) * plotHeight;
                        return (
                          <rect
                            key={account.id}
                            x={groupStart + accountIndex * (groupWidth / accounts.length)}
                            y={amount >= 0 ? chartZeroY - barHeight : chartZeroY}
                            width={barWidth}
                            height={barHeight}
                            rx="2"
                            fill={colors[accountIndex % colors.length]}
                          >
                            <title>{`${account.name}: ${formatMoney(amount)}`}</title>
                          </rect>
                        );
                      })}
                      <text
                        x={chart.left + periodIndex * slotWidth + slotWidth / 2}
                        y={chart.height - 12}
                        textAnchor="middle"
                        fill="var(--muted)"
                        fontSize="11"
                      >
                        {label}
                      </text>
                    </g>
                  );
                })}
                {accountTotals.map((account, accountIndex) => {
                  const color = colors[accountIndex % colors.length];
                  const points = labels.map((_, periodIndex) => {
                    const groupStart =
                      chart.left +
                      periodIndex * slotWidth +
                      (slotWidth - groupWidth) / 2;
                    const x =
                      groupStart +
                      accountIndex * (groupWidth / accounts.length) +
                      barWidth / 2;
                    const amount = account.values[periodIndex];
                    const y =
                      chart.top +
                      plotHeight -
                      ((amount - chartMinimum) / chartRange) * plotHeight;
                    return { x, y, amount };
                  });
                  if (points.every(({ amount }) => amount === 0)) return null;
                  return (
                    <g key={`trend-${account.id}`}>
                      {points.map(({ x, y, amount }, pointIndex) => {
                        if (account.values[pointIndex] === 0) return null;
                        return (
                          <g key={labels[pointIndex].key}>
                            <foreignObject
                              x={x - 11}
                              y={y - 11}
                              width="22"
                              height="22"
                              overflow="visible"
                            >
                              <div
                                className="flex h-[22px] w-[22px] items-center justify-center rounded-full border-2 bg-white shadow-sm"
                                style={{ borderColor: color }}
                                title={`${account.name}, ${labels[pointIndex].label}: ${formatMoney(amount)}`}
                              >
                                <span
                                  className="absolute text-[7px] font-bold text-[var(--primary)]"
                                  aria-hidden="true"
                                >
                                  {account.name
                                    .trim()
                                    .split(/\s+/)
                                    .slice(0, 2)
                                    .map((part) => part[0])
                                    .join("")
                                    .toUpperCase()}
                                </span>
                                {account.logoMimeType && (
                                  <img
                                    className="relative h-[18px] w-[18px] rounded-full bg-white object-contain p-[1px]"
                                    style={{
                                      objectFit: account.logoFit ?? "contain",
                                      transform: `scale(${
                                        account.logoScale === "small"
                                          ? 0.75
                                          : account.logoScale === "large"
                                            ? 1.25
                                            : 1
                                      })`,
                                    }}
                                    src={`/dashboard/finance/savings/${account.id}/logo`}
                                    alt=""
                                  />
                                )}
                              </div>
                            </foreignObject>
                          </g>
                        );
                      })}
                      <polyline
                        points={points
                          .filter((_, pointIndex) => account.values[pointIndex] > 0)
                          .map(({ x, y }) => `${x},${y}`)
                          .join(" ")}
                        fill="none"
                        stroke={color}
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        opacity="0.95"
                        pointerEvents="none"
                      />
                    </g>
                  );
                })}
                </svg>
                </div>
              ) : (
                <p className="rounded-lg border border-dashed border-[var(--line)] p-5 text-center text-sm text-[var(--muted)]">
                  No deposits have been recorded yet. Add savings to start
                  comparing accounts.
                </p>
              )}
            </div>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <section
              className="rounded-lg border border-[var(--line)] p-4"
              aria-labelledby="savings-account-share-heading"
              data-expandable-graph
            >
              <div className="graph-card-heading">
                <h5 id="savings-account-share-heading" className="font-semibold">
                  Account share of positive totals
                </h5>
                <GraphExpandButton />
              </div>
              {!chartsMounted ? (
                <div className="mt-3 min-h-64" aria-hidden="true" />
              ) : positiveAccountTotal > 0 ? (
                <div className="mt-3 flex flex-row items-center justify-center gap-4">
                  <svg
                    className="block w-full max-w-[16rem] flex-1 basis-0"
                    viewBox="0 0 180 180"
                    role="img"
                    aria-labelledby="savings-share-chart-title savings-share-chart-description"
                  >
                    <title id="savings-share-chart-title">
                      Positive contribution share by account
                    </title>
                    <desc id="savings-share-chart-description">
                      {pieSlices
                        .map(
                          ({ account, share }) =>
                            `${account.name}: ${formatMoney(account.total)}, ${(share * 100).toFixed(1)}%`,
                        )
                        .join(". ")}
                    </desc>
                    <circle
                      cx="90"
                      cy="90"
                      r={pieRadius}
                      fill="none"
                      stroke="var(--line)"
                      strokeWidth="26"
                    />
                    {pieSlices.map(({ account, color, share, offset }) => {
                      const segmentLength = share * pieCircumference;
                      return (
                        <circle
                          key={account.id}
                          cx="90"
                          cy="90"
                          r={pieRadius}
                          fill="none"
                          stroke={color}
                          strokeWidth="26"
                          strokeDasharray={`${segmentLength} ${pieCircumference - segmentLength}`}
                          strokeDashoffset={-offset}
                          transform="rotate(-90 90 90)"
                        >
                          <title>
                            {`${account.name}: ${formatMoney(account.total)} (${(share * 100).toFixed(1)}%)`}
                          </title>
                        </circle>
                      );
                    })}
                    <text
                      x="90"
                      y="87"
                      textAnchor="middle"
                      fill="var(--ink)"
                      fontSize="16"
                      fontWeight="700"
                    >
                      {formatAxisAmount(totalAcrossPeriods)}
                    </text>
                    <text
                      x="90"
                      y="106"
                      textAnchor="middle"
                      fill="var(--muted)"
                      fontSize="10"
                    >
                      All accounts
                    </text>
                  </svg>
                  <ul className="w-full max-w-[20rem] flex-1 basis-0 space-y-2">
                    {pieSlices.map(({ account, share }) => {
                      const accountIndex = accountTotals.findIndex(
                        ({ id }) => id === account.id,
                      );
                      const accountColor =
                        colors[accountIndex % colors.length];
                      return (
                        <li
                          key={account.id}
                          className="flex items-start gap-2 rounded-lg p-2 text-sm"
                          style={{
                            backgroundColor: `color-mix(in srgb, ${accountColor} 12%, var(--surface))`,
                            borderLeft: `4px solid ${accountColor}`,
                          }}
                        >
                          <span className="rounded-md bg-white p-0.5">
                            <SavingsAccountLogo
                              accountId={account.id}
                              name={account.name}
                              hasLogo={Boolean(account.logoMimeType)}
                              fit={account.logoFit ?? "contain"}
                              scale={account.logoScale ?? "normal"}
                              size="small"
                            />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block break-words text-[var(--ink)]">
                              {account.name}
                            </span>
                            <span className="block text-xs text-[var(--muted)]">
                              {formatMoney(account.total)} ·{" "}
                              {(share * 100).toFixed(1)}%
                            </span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : (
                <p className="mt-3 rounded-lg border border-dashed border-[var(--line)] p-5 text-center text-sm text-[var(--muted)]">
                  No contribution totals for this period.
                </p>
              )}
            </section>

            <section
              className="rounded-lg border border-[var(--line)] p-4"
              aria-labelledby="savings-all-account-trend-heading"
              data-expandable-graph
            >
              <div className="graph-card-heading">
                <h5 id="savings-all-account-trend-heading" className="font-semibold">
                  All-account period total trend
                </h5>
                <GraphExpandButton />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-full bg-[color-mix(in_srgb,var(--primary)_8%,var(--surface))] px-3 py-1.5 text-xs font-semibold text-[var(--ink)]">
                  Period total: {formatMoney(totalAcrossPeriods)}
                </span>
                <span className="rounded-full border border-[var(--line)] px-3 py-1.5 text-xs font-medium text-[var(--muted)]">
                  Peak: {peakPeriod?.label ?? "No period"} · {formatMoney(periodTotals[peakPeriodIndex] ?? 0)}
                </span>
              </div>
              <div className="mt-3 overflow-x-auto">
                {!chartsMounted ? (
                  <div
                    className="h-[260px] min-w-[720px]"
                    aria-hidden="true"
                  />
                ) : hasContributions ? (
                  <svg
                    className="block h-auto w-full"
                    style={{ minWidth: `${lineChart.width}px` }}
                    viewBox={`0 0 ${lineChart.width} ${lineChart.height}`}
                    role="img"
                    aria-labelledby="savings-total-trend-title savings-total-trend-description"
                  >
                    <title id="savings-total-trend-title">
                      All-account contribution totals by {period}
                    </title>
                    <desc id="savings-total-trend-description">
                      {labels
                        .map(
                          ({ label }, index) =>
                            `${label}: ${formatMoney(periodTotals[index])}`,
                        )
                        .join(". ")}
                    </desc>
                    <defs>
                      <linearGradient id="savings-trend-area" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#2563eb" stopOpacity="0.26" />
                        <stop offset="100%" stopColor="#2563eb" stopOpacity="0.02" />
                      </linearGradient>
                      <filter id="savings-trend-shadow" x="-20%" y="-20%" width="140%" height="140%">
                        <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#2563eb" floodOpacity="0.18" />
                      </filter>
                    </defs>
                    {[0, 1, 2, 3, 4].map((tick) => {
                      const y =
                        lineChart.top + (linePlotHeight * tick) / 4;
                      const amount = lineMaximum - (lineRange * tick) / 4;
                      return (
                        <g key={tick}>
                          <line
                            x1={lineChart.left}
                            x2={lineChart.width - lineChart.right}
                            y1={y}
                            y2={y}
                            stroke="var(--line)"
                            strokeDasharray="3 5"
                          />
                          <text
                            x={lineChart.left - 8}
                            y={y + 4}
                            textAnchor="end"
                            fill="var(--muted)"
                            fontSize="11"
                          >
                            {formatAxisAmount(amount)}
                          </text>
                        </g>
                      );
                    })}
                    {lineAreaPath && (
                      <path d={lineAreaPath} fill="url(#savings-trend-area)" />
                    )}
                    <path
                      d={linePath}
                      fill="none"
                      stroke="#2563eb"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      filter="url(#savings-trend-shadow)"
                    />
                    {linePoints.map(({ x, y, amount }, index) => (
                      <g key={labels[index].key}>
                        <circle
                          cx={x}
                          cy={y}
                          r="7"
                          fill="#ffffff"
                          stroke="#2563eb"
                          strokeWidth="4"
                        >
                          <title>
                            {`${labels[index].label}: ${formatMoney(amount)}`}
                          </title>
                        </circle>
                        <text
                          x={x}
                          y={lineChart.height - 12}
                          textAnchor="middle"
                          fill="var(--muted)"
                          fontSize="12"
                          fontWeight="600"
                        >
                          {labels[index].label}
                        </text>
                      </g>
                    ))}
                  </svg>
                ) : (
                  <p className="rounded-lg border border-dashed border-[var(--line)] p-5 text-center text-sm text-[var(--muted)]">
                    No contribution totals for this period.
                  </p>
                )}
              </div>
            </section>
          </div>

          <div
            className="mt-5 rounded-lg border border-[var(--line)] p-4"
            data-expandable-graph
          >
            <div className="graph-card-heading mb-3">
              <h5 className="font-semibold">Account contributions</h5>
              <GraphExpandButton />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-max border-collapse text-right text-sm">
              <caption className="sr-only">
                {activePeriod.label} savings contributions by account
              </caption>
              <thead className="bg-[color-mix(in_srgb,var(--primary)_6%,var(--surface))] text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th scope="col" className="sticky left-0 bg-[var(--surface)] px-4 py-3 text-left font-semibold">
                    Account
                  </th>
                  {labels.map(({ key, label }) => (
                    <th key={key} scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">
                      {label}
                    </th>
                  ))}
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">
                    Period total
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {accountTotals.map((account) => (
                  <tr key={account.id} className="hover:bg-[color-mix(in_srgb,var(--primary)_3%,var(--surface))]">
                    <th scope="row" className="sticky left-0 whitespace-nowrap bg-[var(--surface)] px-4 py-3 text-left font-medium text-[var(--ink)]">
                      <span className="inline-flex items-center gap-2">
                        <SavingsAccountLogo
                          accountId={account.id}
                          name={account.name}
                          hasLogo={Boolean(account.logoMimeType)}
                          fit={account.logoFit ?? "contain"}
                          scale={account.logoScale ?? "normal"}
                          size="small"
                        />
                        {account.name}
                      </span>
                    </th>
                    {account.values.map((amount, valueIndex) => (
                      <td key={labels[valueIndex].key} className="whitespace-nowrap px-4 py-3 tabular-nums">
                        {formatMoney(amount)}
                      </td>
                    ))}
                    <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums">
                      {formatMoney(account.total)}
                    </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <button
                          type="button"
                          className="link action-link"
                          aria-label={`Edit ${account.name} contributions`}
                          title={`Edit ${account.name} contributions`}
                          onClick={() => {
                            const periodKey =
                              period === "month"
                                ? currentDate.slice(0, 7)
                                : currentDate.slice(0, 4);
                            const monthIndex = labels.findIndex(
                              ({ key }) => key === periodKey,
                            );
                            const selectedIndex =
                              monthIndex >= 0 ? monthIndex : labels.length - 1;
                            const selectedPeriod = labels[selectedIndex];
                            setEditingContribution({
                              accountId: account.id,
                              accountName: account.name,
                              editPeriod: period,
                              periodValue: selectedPeriod.key,
                              periodLabel: selectedPeriod.label,
                              amount: account.values[selectedIndex],
                            });
                          }}
                        >
                          <NavigationIcon name="edit" />
                        </button>
                      </td>
                  </tr>
                ))}
                <tr className="bg-[color-mix(in_srgb,var(--primary)_5%,var(--surface))] font-semibold">
                  <th scope="row" className="sticky left-0 bg-[var(--surface)] px-4 py-3 text-left">
                    All accounts
                  </th>
                  {periodTotals.map((amount, index) => (
                    <td key={labels[index].key} className="whitespace-nowrap px-4 py-3 tabular-nums">
                      {formatMoney(amount)}
                    </td>
                  ))}
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                    {formatMoney(accountTotals.reduce((total, account) => total + account.total, 0))}
                  </td>
                  <td aria-hidden="true" />
                </tr>
              </tbody>
              </table>
            </div>
          </div>
          <dialog
            ref={editDialogRef}
            className="profile-dialog edit-dialog savings-contribution-edit-dialog"
            aria-labelledby="edit-savings-contribution-title"
            onClick={(event) => {
              const bounds = event.currentTarget.getBoundingClientRect();
              const clickedBackdrop =
                event.clientX < bounds.left
                || event.clientX > bounds.right
                || event.clientY < bounds.top
                || event.clientY > bounds.bottom;
              if (clickedBackdrop) closeEditDialog();
            }}
          >
            {editingContribution && (
              <>
                <div className="profile-dialog-heading">
                  <div>
                    <h2 id="edit-savings-contribution-title">
                      {editingContribution.accountName} · {editingContribution.periodLabel}
                    </h2>
                  </div>
                  <button
                    className="profile-dialog-close"
                    type="button"
                    aria-label="Close"
                    onClick={closeEditDialog}
                  >
                    ×
                  </button>
                </div>
                <label className="savings-contribution-field mb-4 grid gap-1.5 text-sm font-medium">
                  {editingContribution.editPeriod === "month" ? "Month" : "Year"}
                  {editingContribution.editPeriod === "year" ? (
                    <input
                      className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
                      type="number"
                      min={1000}
                      max={9998}
                      step={1}
                      placeholder="YYYY"
                      required
                      value={editingContribution.periodValue}
                      onChange={(event) => {
                        const year = event.currentTarget.value;
                        const amount = contributions
                          .filter(
                            (contribution) =>
                              contribution.accountId === editingContribution.accountId
                              && contribution.month.slice(0, 4) === year,
                          )
                          .reduce((total, contribution) => total + contribution.amount, 0);
                        setEditingContribution((current) =>
                          current
                            ? {
                                ...current,
                                periodValue: year,
                                periodLabel: year || "Year",
                                amount,
                              }
                            : current,
                        );
                      }}
                    />
                  ) : (
                    <select
                      className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
                      value={editingContribution.periodValue}
                      onChange={(event) => {
                        const selectedPeriod = labels.find(
                          ({ key }) => key === event.currentTarget.value,
                        );
                        const account = accountTotals.find(
                          ({ id }) => id === editingContribution.accountId,
                        );
                        const periodIndex = labels.findIndex(
                          ({ key }) => key === event.currentTarget.value,
                        );
                        if (selectedPeriod && account) {
                          setEditingContribution((current) =>
                            current
                              ? {
                                  ...current,
                                  periodValue: selectedPeriod.key,
                                  periodLabel: selectedPeriod.label,
                                  amount: account.values[periodIndex],
                                }
                              : current,
                          );
                        }
                      }}
                    >
                      {labels.map(({ key, label }) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  )}
                </label>
                <EditDialogContext.Provider value={handleEditSuccess}>
                  <ActionForm
                    key={`${editingContribution.accountId}-${editingContribution.editPeriod}-${editingContribution.periodValue}`}
                    className="stack savings-contribution-edit-form"
                    action={
                      editingContribution.editPeriod === "year"
                        ? updateSavingsContributionYear.bind(
                            null,
                            editingContribution.accountId,
                            editingContribution.periodValue,
                          )
                        : updateSavingsContributionMonth.bind(
                            null,
                            editingContribution.accountId,
                            editingContribution.periodValue,
                          )
                    }
                    submit="Update amount"
                  >
                    <label className="savings-contribution-field grid gap-1.5 text-sm font-medium">
                      Amount
                      <CurrencyInput
                        name="amount"
                        type="number"
                        min="0"
                        step="0.01"
                        defaultValue={editingContribution.amount.toFixed(2)}
                        required
                      />
                    </label>
                    <CurrentPasswordField />
                  </ActionForm>
                </EditDialogContext.Provider>
              </>
            )}
          </dialog>
        </>
      )}
    </section>
  );
}
