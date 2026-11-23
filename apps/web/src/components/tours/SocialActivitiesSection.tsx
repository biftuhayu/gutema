import { ActionForm } from "@/components/common/ActionForm";
import { DeleteButton, EditButton } from "@/components/common/Buttons";
import { CurrencyInput } from "@/components/common/CurrencyInput";
import { CurrentPasswordField } from "@/components/common/CurrentPasswordField";
import { SavingsPeriodFields } from "@/components/savings/AddSavingsForm";
import { SocialActivitiesTabs } from "@/components/tours/SocialActivitiesTabs";
import {
  createExpense,
  createOtherSaving,
  deleteOtherSaving,
  updateOtherSaving,
} from "@/app/dashboard/actions";
import { money } from "@/lib/api";
import type { OtherSaving, Transaction } from "@app/types";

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

function formatSavingsPeriod(saving: OtherSaving) {
  const date = (saving.date ?? saving.createdAt).slice(0, 10);
  const precision = saving.datePrecision ?? "day";
  if (precision === "year") return date.slice(0, 4);
  const [year, month, day] = date.split("-").map(Number);
  const options: Intl.DateTimeFormatOptions = {
    month: precision === "month" ? "long" : "short",
    year: "numeric",
    timeZone: "UTC",
    ...(precision === "day" ? { day: "numeric" } : {}),
  };
  return new Intl.DateTimeFormat("en-US", {
    ...options,
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

export function SocialActivitiesSection({
  expenses,
  otherSavings,
  selectedDate,
  monthLabel,
  isAdmin,
}: {
  expenses: Transaction[];
  otherSavings: OtherSaving[];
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
          <div className="mb-4">
            <h3 className="font-semibold">Edir</h3>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Record the current balance for an Edir community group. It is
              included in savings outside your goals.
            </p>
          </div>
          <ActionForm
            action={createOtherSaving}
            submit="Add Edir saving"
            className="grid gap-3"
          >
            <label className="grid gap-1.5 text-sm font-medium">
              Group or saving name
              <input
                name="name"
                placeholder="Edir group name"
                minLength={2}
                maxLength={100}
                required
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Current amount
              <CurrencyInput
                name="amount"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                required
              />
            </label>
            <SavingsPeriodFields />
            <label className="grid gap-1.5 text-sm font-medium">
              Note <span className="optional">(optional)</span>
              <input name="description" maxLength={500} />
            </label>
          </ActionForm>
          <section className="mt-5 border-t border-[var(--line)] pt-4">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <h4 id="other-savings-heading" className="text-sm font-semibold">
                  Other savings
                </h4>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Savings recorded outside of a savings goal.
                </p>
              </div>
              <strong className="text-sm">{money(otherSavingsTotal)}</strong>
            </div>
            {otherSavings.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[var(--line)] p-4 text-sm text-[var(--muted)]">
                No other savings recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <caption className="sr-only">
                    Savings recorded outside of a goal
                  </caption>
                  <thead className="bg-[color-mix(in_srgb,var(--primary)_6%,var(--surface))] text-xs uppercase tracking-wide text-[var(--muted)]">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Saving
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Note
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Period
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Amount
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line)]">
                    {otherSavings.map((saving) => (
                      <tr
                        key={saving.id}
                        className="transition-colors hover:bg-[color-mix(in_srgb,var(--primary)_3%,var(--surface))]"
                      >
                        <th scope="row" className="px-4 py-3 font-semibold">
                          {saving.name}
                        </th>
                        <td className="px-4 py-3 text-[var(--muted)]">
                          {saving.description || "—"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-[var(--muted)]">
                          {formatSavingsPeriod(saving)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-semibold">
                          {money(Number(saving.amount))}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex min-w-52 flex-col items-start gap-2">
                            <EditButton title={`Edit ${saving.name} saving`}>
                              <ActionForm
                                action={updateOtherSaving.bind(
                                  null,
                                  saving.id,
                                )}
                                submit="Save changes"
                              >
                                <label className="grid gap-1.5 text-sm font-medium">
                                  Saving name
                                  <input
                                    className="min-h-10 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
                                    name="name"
                                    defaultValue={saving.name}
                                    minLength={2}
                                    maxLength={120}
                                    required
                                  />
                                </label>
                                <label className="grid gap-1.5 text-sm font-medium">
                                  Amount
                                  <CurrencyInput
                                    name="amount"
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    defaultValue={Number(saving.amount)}
                                    required
                                  />
                                </label>
                                <SavingsPeriodFields
                                  date={saving.date ?? saving.createdAt}
                                  datePrecision={saving.datePrecision ?? "day"}
                                />
                                <label className="grid gap-1.5 text-sm font-medium">
                                  Note
                                  <input
                                    className="min-h-10 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
                                    name="description"
                                    defaultValue={saving.description ?? ""}
                                  />
                                </label>
                                <CurrentPasswordField />
                              </ActionForm>
                            </EditButton>
                            {isAdmin && (
                              <DeleteButton
                                action={deleteOtherSaving.bind(
                                  null,
                                  saving.id,
                                )}
                                what={`other saving "${saving.name}"`}
                              />
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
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
