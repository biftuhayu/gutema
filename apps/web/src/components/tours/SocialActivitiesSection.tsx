import { ActionForm } from "@/components/common/ActionForm";
import { CurrencyInput } from "@/components/common/CurrencyInput";
import { EdirContributionsTable } from "@/components/tours/EdirContributionsTable";
import { OtherSavingDialog } from "@/components/tours/OtherSavingDialog";
import { SocialActivitiesTabs } from "@/components/tours/SocialActivitiesTabs";
import { createExpense } from "@/app/dashboard/actions";
import { money } from "@/lib/api";
import type { EdirName, OtherSaving, Transaction } from "@app/types";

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
  selectedDate,
  monthLabel,
  isAdmin,
}: {
  expenses: Transaction[];
  otherSavings: OtherSaving[];
  edirNames: EdirName[];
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
  const socialExpenseTotal = socialExpenses.reduce(
    (total, expense) => total + Number(expense.amount),
    0,
  );
  const otherSavingsTotal = otherSavings.reduce(
    (total, saving) => total + Number(saving.amount),
    0,
  );
  const contributionRounds = Array.from(
    otherSavings
      .reduce((counts, saving) => {
        const key = saving.name.trim().toLowerCase();
        const existing = counts.get(key);
        if (existing) {
          existing.count += 1;
          existing.total += Number(saving.amount);
        } else {
          counts.set(key, {
            name: saving.name.trim(),
            count: 1,
            total: Number(saving.amount),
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
          <section className="rounded-xl border border-[var(--line)] p-4 sm:p-5">
          <section>
            <div className="mb-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h4 id="other-savings-heading" className="text-sm font-semibold">
                    Other savings
                  </h4>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    Savings recorded outside of a savings goal.
                  </p>
                </div>
                <OtherSavingDialog
                  names={edirNames.map(({ name }) => name)}
                />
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
                    <strong className="edir-round-total">{money(total)}</strong>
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
                edirNames={edirNames.map(({ name }) => name)}
              />
            )}
          </section>
          </section>
        }
        socialSupport={
          <section className="rounded-xl border border-[var(--line)] p-4 sm:p-5">
          <div className="mb-4">
            <h3 className="font-semibold">Social</h3>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Log support for social issues, community activities, and
              encouragement.
            </p>
          </div>
          <ActionForm
            action={createExpense}
            submit="Record social expense"
            className="grid gap-3"
          >
            <label className="grid gap-1.5 text-sm font-medium">
              Activity
              <select name="category" defaultValue="" required>
                <option value="" disabled>
                  Select an activity
                </option>
                {expenseCategories.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Amount
              <CurrencyInput
                name="amount"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="0.00"
                required
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Date
              <input
                name="date"
                type="date"
                defaultValue={selectedDate}
                required
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Note <span className="optional">(optional)</span>
              <input name="description" maxLength={500} />
            </label>
          </ActionForm>
          </section>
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

            <section className="rounded-xl border border-[var(--line)] p-4 sm:p-5">
              <div className="mb-4">
                <h3 className="font-semibold">Activity history</h3>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Social issue, community, and encouragement expenses for{" "}
                  {monthLabel}.
                </p>
              </div>
              {socialExpenses.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[var(--line)] p-4 text-sm text-[var(--muted)]">
                  No social activities recorded for {monthLabel}.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--line)]">
                  {socialExpenses.map((expense) => (
                    <li
                      key={expense.id}
                      className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="break-words text-sm font-medium">
                          {expense.category}
                        </p>
                        <p className="mt-1 text-xs text-[var(--muted)]">
                          {formatDate(expense.date)}
                          {expense.description
                            ? ` · ${expense.description}`
                            : ""}
                        </p>
                      </div>
                      <strong className="shrink-0 text-sm text-[var(--bad)]">
                        −{money(Number(expense.amount))}
                      </strong>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        }
      />
    </section>
  );
}
