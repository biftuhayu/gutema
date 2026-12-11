"use client";

import { useMemo, useState } from "react";
import {
  deleteOtherSaving,
  updateOtherSaving,
} from "@/app/dashboard/actions";
import { ActionForm } from "@/components/common/ActionForm";
import { DeleteButton, EditButton } from "@/components/common/Buttons";
import { CurrentPasswordField } from "@/components/common/CurrentPasswordField";
import { CurrencyInput } from "@/components/common/CurrencyInput";
import { SavingsPeriodFields } from "@/components/savings/AddSavingsForm";
import { money } from "@/lib/money";
import type { OtherSaving } from "@app/types";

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

export function EdirContributionsTable({
  savings,
  isAdmin,
}: {
  savings: OtherSaving[];
  isAdmin: boolean;
}) {
  const [selectedContribution, setSelectedContribution] = useState("");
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
        (saving) =>
          saving.name.trim().toLowerCase() === activeContribution,
      )
    : savings;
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
          first.name.trim().toLowerCase() !==
          second.name.trim().toLowerCase()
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
        <label className="edir-contribution-filter">
          <span>Contribution</span>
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
        <table className="edir-savings-table w-full min-w-[640px] border-collapse text-left text-sm">
          <caption className="sr-only">
            Savings recorded outside of a goal
          </caption>
          <thead className="bg-[color-mix(in_srgb,var(--primary)_6%,var(--surface))] text-xs uppercase tracking-wide text-[var(--muted)]">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">
                Contribution
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Amount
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
                  colSpan={5}
                  className="px-4 py-6 text-center text-[var(--muted)]"
                >
                  No contributions found for this Edir.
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
                        buttonIcon={(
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
                        )}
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
                              Amount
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
                          buttonIcon={(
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
                          )}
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
