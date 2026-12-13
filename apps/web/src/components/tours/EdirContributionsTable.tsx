"use client";

import { useMemo, useState } from "react";
import {
  createMissedContributionDebts,
  deleteOtherSaving,
  updateOtherSaving,
} from "@/app/dashboard/actions";
import { ActionForm } from "@/components/common/ActionForm";
import { DeleteButton, EditButton } from "@/components/common/Buttons";
import { CurrentPasswordField } from "@/components/common/CurrentPasswordField";
import { CurrencyInput } from "@/components/common/CurrencyInput";
import { SavingsPeriodFields } from "@/components/savings/AddSavingsForm";
import { EdirExportButtons } from "@/components/tours/EdirExportButtons";
import { money } from "@/lib/money";
import type { Debt, EdirName, OtherSaving } from "@app/types";

type ReminderEdir = {
  id: number | null;
  name: string;
  defaultContributionAmount: number | null;
};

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
  return new Intl.DateTimeFormat("en-US", options).format(
    new Date(Date.UTC(year, month - 1, day)),
  );
}

function getSavingsPeriodRange(saving: OtherSaving) {
  const date = (saving.date ?? saving.createdAt).slice(0, 10);
  const precision = saving.datePrecision ?? "day";
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  if (precision === "year") {
    return { start: `${year}-01-01`, end: `${year}-12-31` };
  }
  if (precision === "month") {
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const monthKey = `${year}-${String(month).padStart(2, "0")}`;
    return {
      start: `${monthKey}-01`,
      end: `${monthKey}-${String(lastDay).padStart(2, "0")}`,
    };
  }
  return { start: date, end: date };
}

function getPaymentReminder(
  savings: OtherSaving[],
  referenceDate: string,
  edirNames: ReminderEdir[],
) {
  const [referenceYear, referenceMonth] = referenceDate
    .slice(0, 7)
    .split("-")
    .map(Number);
  const referenceMonthKey = `${referenceYear}-${String(referenceMonth).padStart(2, "0")}`;
  const grouped = new Map<
    string,
    ReminderEdir & { paidMonths: Set<string> }
  >();
  for (const edirName of edirNames) {
    const trimmedName = edirName.name.trim();
    if (trimmedName) {
      grouped.set(trimmedName.toLowerCase(), {
        id: edirName.id,
        name: trimmedName,
        defaultContributionAmount: edirName.defaultContributionAmount,
        paidMonths: new Set<string>(),
      });
    }
  }
  for (const saving of savings) {
    const name = saving.name.trim();
    const key = name.toLowerCase();
    const current = grouped.get(key) ?? {
      id: null,
      name,
      defaultContributionAmount: null,
      paidMonths: new Set<string>(),
    };
    const date = (saving.date ?? saving.createdAt).slice(0, 10);
    const precision = saving.datePrecision ?? "day";
    if (precision === "year") {
      const year = Number(date.slice(0, 4));
      for (let month = 1; month <= 12; month += 1) {
        current.paidMonths.add(`${year}-${String(month).padStart(2, "0")}`);
      }
    } else {
      current.paidMonths.add(date.slice(0, 7));
    }
    grouped.set(key, current);
  }

  return [...grouped.values()]
    .map(({ id, name, defaultContributionAmount, paidMonths }) => {
      const relevantPaidMonths = [...paidMonths]
        .filter((month) => month <= referenceMonthKey)
        .sort();
      const earliestPaidMonth = relevantPaidMonths[0];
      if (!earliestPaidMonth) {
        return {
          id,
          name,
          defaultContributionAmount,
          unpaidMonths: [referenceMonthKey],
        };
      }
      let year = referenceYear;
      let month = referenceMonth;
      const unpaidMonths: string[] = [];

      while (true) {
        const monthKey = `${year}-${String(month).padStart(2, "0")}`;
        if (paidMonths.has(monthKey)) break;
        if (monthKey < earliestPaidMonth) break;
        unpaidMonths.push(monthKey);
        month -= 1;
        if (month === 0) {
          year -= 1;
          month = 12;
        }
      }

      return { id, name, defaultContributionAmount, unpaidMonths };
    })
    .filter(({ unpaidMonths }) => unpaidMonths.length > 0);
}

export function EdirContributionsTable({
  savings,
  isAdmin,
  referenceDate,
  edirNames,
  debts,
}: {
  savings: OtherSaving[];
  isAdmin: boolean;
  referenceDate: string;
  edirNames: EdirName[];
  debts: Debt[];
}) {
  const [selectedContribution, setSelectedContribution] = useState("");
  const [remindersExpanded, setRemindersExpanded] = useState(false);
  const contributionNames = useMemo(() => {
    const names = new Map<string, string>();
    for (const saving of savings) {
      const name = saving.name.trim();
      const key = name.toLowerCase();
      if (!names.has(key)) names.set(key, name);
    }
    return [...names.entries()].sort((first, second) =>
      first[1].localeCompare(second[1]),
    );
  }, [savings]);
  const activeContribution = contributionNames.some(
    ([key]) => key === selectedContribution,
  )
    ? selectedContribution
    : "";
  const filteredSavings = activeContribution
    ? savings.filter(
        (saving) => saving.name.trim().toLowerCase() === activeContribution,
      )
    : savings;
  const exportRows = filteredSavings.map((saving) => ({
    edir: saving.name,
    contribution: Number(saving.amount),
    specialContribution: Number(saving.specialContributionAmount ?? 0),
    totalContribution:
      Number(saving.amount) +
      Number(saving.specialContributionAmount ?? 0),
    period: formatSavingsPeriod(saving),
    note: saving.description?.trim() ?? "",
  }));
  const allEdirNames = new Map<string, ReminderEdir>();
  for (const edirName of edirNames) {
    const trimmedName = edirName.name.trim();
    if (trimmedName) {
      allEdirNames.set(trimmedName.toLowerCase(), {
        id: edirName.id,
        name: trimmedName,
        defaultContributionAmount: edirName.defaultContributionAmount,
      });
    }
  }
  for (const saving of savings) {
    const name = saving.name.trim();
    if (name && !allEdirNames.has(name.toLowerCase())) {
      allEdirNames.set(name.toLowerCase(), {
        id: null,
        name,
        defaultContributionAmount: null,
      });
    }
  }
  const remindersForAllEdirs = getPaymentReminder(savings, referenceDate, [
    ...allEdirNames.values(),
  ]);
  const visiblePaymentReminders = activeContribution
    ? remindersForAllEdirs.filter(
        ({ name }) => name.trim().toLowerCase() === activeContribution,
      )
    : remindersForAllEdirs;
  const importedMonthsByEdir = useMemo(() => {
    const monthsByEdir = new Map<number, Set<string>>();
    for (const debt of debts) {
      if (
        debt.source !== "missed_contribution" ||
        debt.edirNameId === null ||
        debt.contributionMonth === null
      ) {
        continue;
      }
      const months = monthsByEdir.get(debt.edirNameId) ?? new Set<string>();
      months.add(debt.contributionMonth);
      monthsByEdir.set(debt.edirNameId, months);
    }
    return monthsByEdir;
  }, [debts]);
  const overlappingSavingIds = useMemo(() => {
    const ids = new Set<number>();
    for (let firstIndex = 0; firstIndex < savings.length; firstIndex += 1) {
      const first = savings[firstIndex];
      const firstRange = getSavingsPeriodRange(first);
      for (
        let secondIndex = firstIndex + 1;
        secondIndex < savings.length;
        secondIndex += 1
      ) {
        const second = savings[secondIndex];
        if (
          first.name.trim().toLowerCase() !== second.name.trim().toLowerCase()
        ) {
          continue;
        }
        const secondRange = getSavingsPeriodRange(second);
        if (
          firstRange.start <= secondRange.end &&
          secondRange.start <= firstRange.end
        ) {
          ids.add(first.id);
          ids.add(second.id);
        }
      }
    }
    return ids;
  }, [savings]);

  return (
    <>
      <div className="edir-contribution-table-toolbar">
        <div className="edir-toolbar-left">
          <EdirExportButtons rows={exportRows} />
          {visiblePaymentReminders.length > 0 && (
            <section className="edir-payment-reminder">
              <button
                type="button"
                className="edir-payment-reminder-toggle"
                aria-expanded={remindersExpanded}
                onClick={() => setRemindersExpanded((expanded) => !expanded)}
              >
                <span className="edir-payment-reminder-icon" aria-hidden="true">
                  !
                </span>
                <span>Reminder!</span>
                <span className="edir-payment-reminder-count">
                  {visiblePaymentReminders.reduce(
                    (total, reminder) => total + reminder.unpaidMonths.length,
                    0,
                  )}
                </span>
                <span
                  className="edir-payment-reminder-chevron"
                  aria-hidden="true"
                >
                  {remindersExpanded ? "−" : "+"}
                </span>
              </button>
              {remindersExpanded && (
                <ul className="edir-payment-reminder-list">
                  {visiblePaymentReminders.map((reminder) => {
                    const importedMonths =
                      reminder.id === null
                        ? new Set<string>()
                        : (importedMonthsByEdir.get(reminder.id) ??
                          new Set<string>());
                    const monthsToCreate = reminder.unpaidMonths.filter(
                      (month) => !importedMonths.has(month),
                    );
                    const monthlyAmount = reminder.defaultContributionAmount;
                    const hasMonthlyAmount =
                      monthlyAmount !== null &&
                      Number.isFinite(Number(monthlyAmount)) &&
                      Number(monthlyAmount) > 0;
                    const canCreate =
                      reminder.id !== null &&
                      hasMonthlyAmount &&
                      monthsToCreate.length > 0;

                    return (
                      <li key={reminder.name}>
                        <div>
                          <strong>
                            {reminder.name}{" "}
                            <span className="edir-payment-reminder-month-count">
                              ({reminder.unpaidMonths.length})
                            </span>
                            :
                          </strong>{" "}
                          {reminder.unpaidMonths
                            .map((monthKey) => {
                              const [year, month] = monthKey
                                .split("-")
                                .map(Number);
                              return new Intl.DateTimeFormat("en-US", {
                                month: "long",
                                year: "numeric",
                                timeZone: "UTC",
                              }).format(new Date(Date.UTC(year, month - 1, 1)));
                            })
                            .join(", ")}
                          <p className="edir-payment-reminder-debt-summary">
                            {hasMonthlyAmount
                              ? `${money(Number(monthlyAmount))} per month · ${money(Number(monthlyAmount) * monthsToCreate.length)} to add`
                              : "Set a default contribution in Settings to create debts."}
                          </p>
                        </div>
                        {canCreate ? (
                          <ActionForm
                            action={createMissedContributionDebts}
                            submit={`Create ${monthsToCreate.length} debt${monthsToCreate.length === 1 ? "" : "s"}`}
                            className="edir-missed-debt-form"
                          >
                            <input
                              type="hidden"
                              name="edirNameId"
                              value={reminder.id ?? ""}
                            />
                            {monthsToCreate.map((month) => (
                              <input
                                key={month}
                                type="hidden"
                                name="months"
                                value={month}
                              />
                            ))}
                          </ActionForm>
                        ) : monthsToCreate.length === 0 ? (
                          <span className="edir-payment-reminder-imported">
                            Already in Debt
                          </span>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}
        </div>
        <label className="edir-contribution-filter">
          <span>Edir</span>
          <select
            aria-label="Filter contributions by Edir"
            value={activeContribution}
            onChange={(event) =>
              setSelectedContribution(event.currentTarget.value)
            }
          >
            <option value="">All</option>
            {contributionNames.map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
        <table className="edir-savings-table w-full min-w-[900px] border-collapse text-left text-sm">
          <caption className="sr-only">
            Traditional social contributions or engagements.
          </caption>
          <thead className="bg-[color-mix(in_srgb,var(--primary)_6%,var(--surface))] text-xs uppercase tracking-wide text-[var(--muted)]">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">
                Edir
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Contribution
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Special contribution
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Total
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Period
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Note
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {filteredSavings.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-6 text-center text-[var(--muted)]"
                >
                  {savings.length === 0
                    ? "No Edir contributions recorded yet."
                    : "No contributions found for this Edir."}
                </td>
              </tr>
            ) : (
              filteredSavings.map((saving) => (
                <tr
                  key={saving.id}
                  className="transition-colors hover:bg-[color-mix(in_srgb,var(--primary)_3%,var(--surface))]"
                >
                  <th scope="row" className="px-4 py-3 font-semibold">
                    {saving.name}
                  </th>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold">
                    {money(Number(saving.amount))}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-[var(--muted)]">
                    {saving.specialContributionAmount == null
                      ? "—"
                      : money(Number(saving.specialContributionAmount))}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold">
                    {money(
                      Number(saving.amount) +
                        Number(saving.specialContributionAmount ?? 0),
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-[var(--muted)]">
                    <span className="edir-contribution-period">
                      {formatSavingsPeriod(saving)}
                      {overlappingSavingIds.has(saving.id) && (
                        <span
                          className="edir-overlap-warning"
                          role="img"
                          aria-label="Overlapping contribution period"
                          title="This Edir period overlaps another contribution"
                        >
                          !
                        </span>
                      )}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[var(--muted)]">
                    {saving.description || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <EditButton
                        title={`Edit ${saving.name} saving`}
                        eyebrow=""
                        dialogClassName="edir-saving-edit-dialog"
                        buttonIcon={
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M12 20h9" />
                            <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
                          </svg>
                        }
                      >
                        <ActionForm
                          action={updateOtherSaving.bind(null, saving.id)}
                          submit="Save changes"
                          className="stack edir-saving-edit-form"
                        >
                          <label className="grid gap-1.5 text-sm font-medium">
                            Edir name
                            <input
                              value={saving.name}
                              readOnly
                              aria-readonly="true"
                            />
                          </label>
                          <label className="grid gap-1.5 text-sm font-medium">
                            <span>
                              Contribution
                              <span
                                className="required-field-marker"
                                aria-hidden="true"
                              >
                                *
                              </span>
                            </span>
                            <CurrencyInput
                              name="amount"
                              type="number"
                              min="0.01"
                              step="0.01"
                              defaultValue={Number(saving.amount)}
                              required
                            />
                          </label>
                          <label className="edir-saving-special-contribution-field grid gap-1.5 text-sm font-medium">
                            Special contribution
                            <CurrencyInput
                              name="specialContributionAmount"
                              type="number"
                              min="0"
                              max="9999999999.99"
                              step="0.01"
                              defaultValue={
                                saving.specialContributionAmount ?? ""
                              }
                            />
                          </label>
                          <SavingsPeriodFields
                            date={saving.date ?? saving.createdAt}
                            datePrecision={saving.datePrecision ?? "day"}
                          />
                          <label className="edir-saving-note-field grid gap-1.5 text-sm font-medium">
                            Note
                            <textarea
                              className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-[var(--ink)]"
                              name="description"
                              defaultValue={saving.description ?? ""}
                              maxLength={500}
                              rows={3}
                            />
                          </label>
                          <CurrentPasswordField />
                        </ActionForm>
                      </EditButton>
                      {isAdmin && (
                        <DeleteButton
                          action={deleteOtherSaving.bind(null, saving.id)}
                          what={`other saving "${saving.name}"`}
                          buttonIcon={
                            <svg
                              aria-hidden="true"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M3 6h18" />
                              <path d="M8 6V4h8v2" />
                              <path d="M19 6l-1 14H6L5 6" />
                              <path d="M10 11v5M14 11v5" />
                            </svg>
                          }
                        />
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
