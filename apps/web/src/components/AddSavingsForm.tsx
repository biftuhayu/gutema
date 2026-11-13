"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { addSavingsContribution, createOtherSaving } from "@/app/dashboard/actions";

type GoalOption = { id: number; name: string };

export function AddSavingsForm({ goals }: { goals: GoalOption[] }) {
  const [savingSource, setSavingSource] = useState<"goal" | "other">("goal");
  const [goalId, setGoalId] = useState(goals[0]?.id ?? 0);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Saving source">
        <button
          type="button"
          aria-pressed={savingSource === "goal"}
          onClick={() => setSavingSource("goal")}
          className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
            savingSource === "goal"
              ? "bg-[var(--primary)] text-[var(--primary-ink)]"
              : "border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)]"
          }`}
        >
          Savings goal
        </button>
        <button
          type="button"
          aria-pressed={savingSource === "other"}
          onClick={() => setSavingSource("other")}
          className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
            savingSource === "other"
              ? "bg-[var(--primary)] text-[var(--primary-ink)]"
              : "border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)]"
          }`}
        >
          Other saving
        </button>
      </div>

      {savingSource === "goal" ? (
        goals.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">
            Create a savings goal first, or choose Other saving.
          </p>
        ) : (
          <ActionForm
            action={addSavingsContribution.bind(null, goalId)}
            submit="Add to goal"
          >
            <label className="grid gap-1.5 text-sm font-medium">
              Savings goal
              <select
                className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
                value={goalId}
                onChange={(event) => setGoalId(Number(event.currentTarget.value))}
              >
                {goals.map((goal) => (
                  <option key={goal.id} value={goal.id}>{goal.name}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Amount
              <input
                className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
                name="amount"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="0.00"
                required
              />
            </label>
          </ActionForm>
        )
      ) : (
        <ActionForm action={createOtherSaving} submit="Record saving">
          <label className="grid gap-1.5 text-sm font-medium">
            Saving name
            <input
              className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
              name="name"
              placeholder="e.g. Cash reserve"
              minLength={2}
              maxLength={120}
              required
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Amount
            <input
              className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
              name="amount"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="0.00"
              required
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Note <span className="font-normal text-[var(--muted)]">(optional)</span>
            <input
              className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
              name="description"
              placeholder="Where is this saving kept?"
            />
          </label>
        </ActionForm>
      )}
    </div>
  );
}
