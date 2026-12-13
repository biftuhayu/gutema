import { EdirContributionsTable } from "@/components/tours/EdirContributionsTable";
import { OtherSavingDialog } from "@/components/tours/OtherSavingDialog";
import { SocialExpenseDialog } from "@/components/tours/SocialExpenseDialog";
import { SocialActivitiesTabs } from "@/components/tours/SocialActivitiesTabs";
import { DataExportMenu } from "@/components/common/DataExportMenu";
import { GraphExpandButton } from "@/components/common/GraphExpandButton";
import { money } from "@/lib/api";
import type { Debt, EdirName, OtherSaving, Transaction } from "@app/types";

const expenseCategories = [
  {
    value: "Social issue support",
    label: "Social issues",
    keys: ["social issue support", "social issues"],
  },
  {
    value: "Community support",
    label: "Community",
    keys: ["community support", "community"],
  },
  {
    value: "Encouragement",
    label: "Encouragement",
    keys: ["encouragement"],
  },
  {
    value: "Social activities",
    label: "Other social activities",
    keys: ["social activities"],
  },
];

function formatDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

function ordinalSuffix(value: number) {
  const remainder100 = value % 100;
  if (remainder100 >= 11 && remainder100 <= 13) return "th";
  switch (value % 10) {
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

export function SocialActivitiesSection({
  expenses,
  otherSavings,
  edirNames,
  debts,
  selectedDate,
  monthLabel,
  isAdmin,
}: {
  expenses: Transaction[];
  otherSavings: OtherSaving[];
  edirNames: EdirName[];
  debts: Debt[];
  selectedDate: string;
  monthLabel: string;
  isAdmin: boolean;
}) {
  const socialExpenseKeys = new Set(
    expenseCategories.flatMap(({ keys }) => keys),
  );
  const socialExpenses = expenses
    .filter((expense) =>
      socialExpenseKeys.has(expense.category.trim().toLowerCase()),
    )
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const socialExpenseExportSections = [
    {
      title: `Social expenses for ${monthLabel}`,
      columns: ["Activity", "Amount (ETB)", "Date", "Note"],
      rows: socialExpenses.map((expense) => [
        expense.category,
        -Number(expense.amount),
        formatDate(expense.date),
        expense.description ?? "",
      ]),
    },
  ];
  const socialExpenseTotal = socialExpenses.reduce(
    (total, expense) => total + Number(expense.amount),
    0,
  );
  const otherSavingsTotal = otherSavings.reduce(
    (total, saving) =>
      total +
      Number(saving.amount) +
      Number(saving.specialContributionAmount ?? 0),
    0,
  );
  const contributionRounds = Array.from(
    otherSavings
      .reduce((counts, saving) => {
        const key = saving.name.trim().toLowerCase();
        const total =
          Number(saving.amount) +
          Number(saving.specialContributionAmount ?? 0);
        const existing = counts.get(key);
        if (existing) {
          existing.count += 1;
          existing.total += total;
        } else {
          counts.set(key, {
            name: saving.name.trim(),
            count: 1,
            total,
          });
        }
        return counts;
      }, new Map<string, { name: string; count: number; total: number }>())
      .values(),
  ).sort((first, second) => first.name.localeCompare(second.name));
  const categoryTotals = expenseCategories.map((category) => ({
    ...category,
    total: socialExpenses
      .filter((expense) =>
        category.keys.includes(expense.category.trim().toLowerCase()),
      )
      .reduce((total, expense) => total + Number(expense.amount), 0),
    count: socialExpenses.filter((expense) =>
      category.keys.includes(expense.category.trim().toLowerCase()),
    ).length,
  }));

  return (
    <section
      id="social-activities"
      className="scroll-mt-8 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-sm sm:p-7"
      aria-label="Social activities"
    >
      <SocialActivitiesTabs
        traditionalSaving={
          <section
            className="rounded-xl border border-[var(--line)] p-4 sm:p-5"
            data-expandable-graph
          >
            <section>
              <div className="mb-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4
                      id="other-savings-heading"
                      className="text-sm font-semibold"
                    >
                      Social Responsibilities &amp; activities
                    </h4>
                    <p className="mt-1 text-sm text-[var(--muted)]">
                      Traditional social contributions or engagements.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <GraphExpandButton viewName="Edir contributions" />
                    <OtherSavingDialog names={edirNames} />
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {contributionRounds.map(({ name, count, total }) => (
                    <span
                      key={name}
                      className="edir-round-badge"
                      aria-label={`${name}: ${count}${ordinalSuffix(count)} contribution round, total ${money(total)}`}
                      title={`${name}: ${count}${ordinalSuffix(count)} contribution round, total ${money(total)}`}
                    >
                      <span className="edir-round-name">{name}</span>
                      <span className="edir-round-description">
                        <span className="edir-round-number">
                          {count}
                          <sup>{ordinalSuffix(count)}</sup>
                        </span>
                        <span className="edir-round-label">round</span>
                      </span>
                      <strong className="edir-round-total">
                        {money(total)}
                      </strong>
                    </span>
                  ))}
                  <span
                    className="edir-round-badge edir-overall-total"
                    aria-label={`Overall Edir contributions: ${money(otherSavingsTotal)}`}
                  >
                    <span className="edir-round-name">Overall</span>
                    <strong className="edir-round-total">
                      {money(otherSavingsTotal)}
                    </strong>
                  </span>
                </div>
              </div>
              {otherSavings.length === 0 && edirNames.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[var(--line)] p-4 text-sm text-[var(--muted)]">
                  No other savings recorded yet.
                </p>
              ) : (
                <EdirContributionsTable
                  savings={otherSavings}
                  isAdmin={isAdmin}
                  referenceDate={selectedDate}
                  edirNames={edirNames}
                  debts={debts}
                />
              )}
            </section>
          </section>
        }
        socialSupport={
          <div className="space-y-4">
            <header className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold">Social Participation</h3>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Support for social issues, community activities, and
                  encouragement. Note:- It is directly connected to Expense
                  management.
                </p>
              </div>
              <SocialExpenseDialog
                categories={expenseCategories}
                date={selectedDate}
              />
            </header>
            <section className="rounded-xl border border-[var(--line)] p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h4 className="font-semibold">Social expense history</h4>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    Expenses recorded for {monthLabel}.
                  </p>
                </div>
                <DataExportMenu
                  title={`Social expenses ${monthLabel}`}
                  sections={socialExpenseExportSections}
                  className="social-expense-export"
                />
              </div>
              <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <caption className="sr-only">
                    Social expenses for {monthLabel}
                  </caption>
                  <thead className="bg-[color-mix(in_srgb,var(--primary)_6%,var(--surface))] text-xs uppercase tracking-wide text-[var(--muted)]">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Activity
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Amount
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Date
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Note
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line)]">
                    {socialExpenses.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-4 py-6 text-center text-[var(--muted)]"
                        >
                          No social activities recorded for {monthLabel}.
                        </td>
                      </tr>
                    ) : (
                      socialExpenses.map((expense) => (
                        <tr
                          key={expense.id}
                          className="transition-colors hover:bg-[color-mix(in_srgb,var(--primary)_3%,var(--surface))]"
                        >
                          <th scope="row" className="px-4 py-3 font-semibold">
                            {expense.category}
                          </th>
                          <td className="whitespace-nowrap px-4 py-3 font-semibold text-[var(--bad)]">
                            −{money(Number(expense.amount))}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-[var(--muted)]">
                            {formatDate(expense.date)}
                          </td>
                          <td className="px-4 py-3 text-[var(--muted)]">
                            {expense.description || "—"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        }
        activities={
          <div className="space-y-5">
            <header className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="eyebrow">COMMUNITY &amp; SUPPORT</p>
                <h2 className="text-xl font-semibold">Social activities</h2>
                <p className="mt-1 max-w-2xl text-sm text-[var(--muted)]">
                  Track traditional group savings and money shared for social
                  issues, community support, and encouragement.
                </p>
              </div>
              <span className="rounded-full border border-[var(--line)] px-3 py-1 text-sm text-[var(--muted)]">
                {monthLabel}
              </span>
            </header>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              <article className="rounded-xl border border-[var(--line)] p-4">
                <p className="text-sm text-[var(--muted)]">
                  Traditional &amp; other savings
                </p>
                <p className="mt-1 text-xl font-semibold">
                  {money(otherSavingsTotal)}
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {otherSavings.length} balance
                  {otherSavings.length === 1 ? "" : "s"} outside savings goals
                </p>
              </article>
              <article className="rounded-xl border border-[var(--line)] p-4">
                <p className="text-sm text-[var(--muted)]">Social spending</p>
                <p className="mt-1 text-xl font-semibold">
                  {money(socialExpenseTotal)}
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {socialExpenses.length} expense
                  {socialExpenses.length === 1 ? "" : "s"} this month
                </p>
              </article>
              {categoryTotals.slice(0, 3).map(({ label, total, count }) => (
                <article
                  key={label}
                  className="rounded-xl border border-[var(--line)] p-4"
                >
                  <p className="text-sm text-[var(--muted)]">{label}</p>
                  <p className="mt-1 text-xl font-semibold">{money(total)}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {count} expense{count === 1 ? "" : "s"} this month
                  </p>
                </article>
              ))}
            </div>
          </div>
        }
      />
    </section>
  );
}
