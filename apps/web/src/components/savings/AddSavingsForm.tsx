"use client";

import { useCallback, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ActionForm } from "@/components/common/ActionForm";
import { CurrentPasswordField } from "@/components/common/CurrentPasswordField";
import { CurrencyInput } from "@/components/common/CurrencyInput";
import {
  addSavingsContribution,
  createSavingsPlan,
  createOtherSaving,
  createSavingsGoal,
  updateSavingsGoal,
} from "@/app/dashboard/actions";
import { SavingsAccountLogoPicker } from "@/components/savings/SavingsAccountLogoPicker";
import type { SavingsDatePrecision, SavingsGoal } from "@app/types";
import { EditDialogContext } from "../common/EditDialogContext";

type GoalOption = { id: number; name: string };

function isSavingsDatePrecision(value: string): value is SavingsDatePrecision {
  return value === "day" || value === "month" || value === "year";
}

function convertPeriodValue(
  value: string,
  from: SavingsDatePrecision,
  to: SavingsDatePrecision,
) {
  if (!value || from === to) return value;
  const year = value.slice(0, 4);
  if (to === "year") return year;
  if (to === "month") return from === "day" ? value.slice(0, 7) : `${year}-01`;
  return from === "year" ? `${year}-01-01` : `${value}-01`;
}

function periodInputValue(date: string, precision: SavingsDatePrecision) {
  if (precision === "year") return date.slice(0, 4);
  if (precision === "month") return date.slice(0, 7);
  return date.slice(0, 10);
}

export function SavingsPeriodFields({
  date,
  datePrecision = "day",
}: {
  date?: string | null;
  datePrecision?: SavingsDatePrecision;
}) {
  const [precision, setPrecision] = useState(datePrecision);
  const [period, setPeriod] = useState(
    date ? periodInputValue(date, datePrecision) : "",
  );
  const periodType = precision === "day" ? "date" : precision;
  const periodLabel = precision === "day" ? "Date" : precision === "month" ? "Month" : "Year";

  return (
    <div className="grid gap-3 sm:grid-cols-2 savings-period-fields">
      <label className="grid gap-1.5 text-sm font-medium">
        <span>
          Period type
          <span className="required-field-marker" aria-hidden="true">
            *
          </span>
        </span>
        <select
          className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
          name="datePrecision"
          value={precision}
          required
          onChange={(event) => {
            const nextPrecision = event.currentTarget.value;
            if (!isSavingsDatePrecision(nextPrecision)) return;
            setPeriod((current) => convertPeriodValue(current, precision, nextPrecision));
            setPrecision(nextPrecision);
          }}
        >
          <option value="day">Date</option>
          <option value="month">Month</option>
          <option value="year">Year</option>
        </select>
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        <span>
          {periodLabel}
          <span className="required-field-marker" aria-hidden="true">
            *
          </span>
        </span>
        <input
          className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
          name="period"
          type={periodType}
          value={period}
          min={precision === "year" ? 1000 : undefined}
          max={precision === "year" ? 9998 : undefined}
          step={precision === "year" ? 1 : undefined}
          required
          onChange={(event) => setPeriod(event.currentTarget.value)}
        />
      </label>
    </div>
  );
}

export function AddSavingsAccountDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const [formKey, setFormKey] = useState(0);
  const closeDialog = useCallback(() => dialogRef.current?.close(), []);
  const handleSuccess = useCallback(() => {
    setFormKey((key) => key + 1);
    closeDialog();
  }, [closeDialog]);

  return (
    <>
      <button
        className="btn plus-icon-button savings-account-add-button"
        type="button"
        aria-haspopup="dialog"
        aria-controls={dialogId}
        aria-label="Add account"
        title="Add account"
        onClick={() => dialogRef.current?.showModal()}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="size-4"
          aria-hidden="true"
        >
          <path
            d="M12 5v14M5 12h14"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>
      <dialog
        ref={dialogRef}
        id={dialogId}
        className="profile-dialog add-account-dialog"
        aria-labelledby={`${dialogId}-title`}
        onClick={(event) => {
          const bounds = event.currentTarget.getBoundingClientRect();
          const outside =
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom;
          if (outside) closeDialog();
        }}
      >
        <div className="profile-dialog-heading">
          <div>
            <p className="eyebrow">SAVINGS ACCOUNT</p>
            <h2 id={`${dialogId}-title`}>Add bank account</h2>
          </div>
          <button
            className="profile-dialog-close"
            type="button"
            aria-label="Close"
            onClick={closeDialog}
          >
            ×
          </button>
        </div>
        <p className="section-copy mb-5">
          Add a bank account and its details.
        </p>
        <EditDialogContext.Provider value={closeDialog}>
          <ActionForm
            key={formKey}
            action={createSavingsGoal}
            submit="Add account"
            onSuccess={handleSuccess}
          >
            <div className="add-account-form-grid">
              <label className="grid gap-1.5 text-sm font-medium">
                Account name
                <input
                  className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
                  name="name"
                  placeholder="e.g. Investment savings"
                  minLength={2}
                  required
                />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">
                Bank name{" "}
                <span className="font-normal text-[var(--muted)]">
                  (optional)
                </span>
                <input
                  className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
                  name="bankName"
                  placeholder="e.g. Commercial Bank"
                  maxLength={120}
                />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">
                Account number
                <input
                  className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
                  name="accountNumber"
                  placeholder="Enter account number"
                  maxLength={64}
                  required
                />
              </label>
              <SavingsAccountLogoPicker
                name="New account"
                hasLogo={false}
                label="Account logo"
                initialFit="contain"
                initialScale="normal"
              />
              <label className="grid gap-1.5 text-sm font-medium add-account-full-row">
                Account status
                <select
                  className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
                  name="accountStatus"
                  defaultValue="open"
                >
                  <option value="open">Open account</option>
                  <option value="closed">Closed account</option>
                </select>
              </label>
            </div>
          </ActionForm>
        </EditDialogContext.Provider>
      </dialog>
    </>
  );
}

export function AddSavingsDialog({ goals }: { goals: GoalOption[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const closeDialog = useCallback(() => dialogRef.current?.close(), []);

  return (
    <div>
      <button
        className="btn plus-icon-button saving-analysis-add-button"
        type="button"
        aria-haspopup="dialog"
        aria-controls={dialogId}
        aria-label="Add saving"
        title="Add saving"
        onClick={() => dialogRef.current?.showModal()}
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 5v14M5 12h14"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>
      <dialog
        ref={dialogRef}
        id={dialogId}
        className="profile-dialog add-saving-dialog"
        aria-labelledby={`${dialogId}-title`}
        onClick={(event) => {
          const bounds = event.currentTarget.getBoundingClientRect();
          const outside =
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom;
          if (outside) closeDialog();
        }}
      >
        <div className="profile-dialog-heading">
          <div>
            <p className="eyebrow">SAVINGS PLAN</p>
            <h2 id={`${dialogId}-title`}>Add saving</h2>
          </div>
          <button
            className="profile-dialog-close"
            type="button"
            aria-label="Close"
            onClick={closeDialog}
          >
            ×
          </button>
        </div>
        <p className="section-copy mb-3">
          Add money to a savings goal or record a separate saving.
        </p>
        <EditDialogContext.Provider value={closeDialog}>
          <AddSavingsForm goals={goals} />
        </EditDialogContext.Provider>
      </dialog>
    </div>
  );
}

export function CreateSavingsPlanDialog({
  accounts,
}: {
  accounts: SavingsGoal[];
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const closeDialog = useCallback(() => dialogRef.current?.close(), []);
  const handleSuccess = useCallback(() => {
    closeDialog();
    router.refresh();
  }, [closeDialog, router]);
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? 0);
  const selectedAccount =
    accounts.find((account) => account.id === accountId) ?? accounts[0];

  return (
    <>
      <button
        className="btn plus-icon-button savings-plan-add-button"
        type="button"
        aria-haspopup="dialog"
        aria-controls={dialogId}
        aria-label="Add savings plan"
        title="Add savings plan"
        onClick={() => dialogRef.current?.showModal()}
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 5v14M5 12h14"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>
      <dialog
        ref={dialogRef}
        id={dialogId}
        className="profile-dialog create-savings-plan-dialog"
        aria-label="Create a savings plan"
        onClick={(event) => {
          const bounds = event.currentTarget.getBoundingClientRect();
          const outside =
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom;
          if (outside) closeDialog();
        }}
      >
        <div className="profile-dialog-heading">
          <p className="eyebrow">SAVINGS PLAN</p>
          <button
            className="profile-dialog-close"
            type="button"
            aria-label="Close"
            onClick={closeDialog}
          >
            ×
          </button>
        </div>
        <EditDialogContext.Provider value={handleSuccess}>
          {selectedAccount ? (
            <>
              <ActionForm
                key={`${selectedAccount.id}-${selectedAccount.targetAmount ?? ""}-${selectedAccount.targetDate ?? ""}-${selectedAccount.description ?? ""}`}
                action={createSavingsPlan.bind(null, selectedAccount.id)}
                submit="Create plan"
                className="create-savings-plan-form"
              >
                <label className="grid gap-1.5 text-sm font-medium">
                  <span>
                    Goal name
                    <span className="required-field-marker" aria-hidden="true">
                      *
                    </span>
                  </span>
                  <select
                    className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
                    value={selectedAccount.id}
                    required
                    onChange={(event) =>
                      setAccountId(Number(event.currentTarget.value))
                    }
                  >
                    {accounts.map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  <span>
                    Target amount
                    <span className="required-field-marker" aria-hidden="true">
                      *
                    </span>
                  </span>
                  <CurrencyInput
                    name="targetAmount"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    defaultValue={selectedAccount.targetAmount ?? ""}
                    required
                  />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  Target date
                  <input
                    className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
                    name="targetDate"
                    type="date"
                    defaultValue={selectedAccount.targetDate ?? ""}
                  />
                </label>
                <label className="create-savings-plan-note grid gap-1.5 text-sm font-medium">
                  Note
                  <textarea
                    className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-[var(--ink)]"
                    name="description"
                    placeholder="What are you saving for?"
                    defaultValue={selectedAccount.description ?? ""}
                  />
                </label>
              </ActionForm>
            </>
          ) : (
            <p className="text-sm text-[var(--muted)]">
              Add a savings account in the Accounts tab before creating a plan.
            </p>
          )}
        </EditDialogContext.Provider>
      </dialog>
    </>
  );
}

export function AddSavingsForm({ goals }: { goals: GoalOption[] }) {
  const [savingSource, setSavingSource] = useState<"goal" | "other">("goal");
  const [goalId, setGoalId] = useState(goals[0]?.id ?? 0);

  return (
    <div className="add-savings-form">
      <div className="saving-source-tabs" role="group" aria-label="Saving source">
        <button
          type="button"
          aria-pressed={savingSource === "goal"}
          onClick={() => setSavingSource("goal")}
          className={`saving-source-tab${savingSource === "goal" ? " is-active" : ""}`}
        >
          Savings goal
        </button>
        <button
          type="button"
          aria-pressed={savingSource === "other"}
          onClick={() => setSavingSource("other")}
          className={`saving-source-tab${savingSource === "other" ? " is-active" : ""}`}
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
            className="stack add-savings-fields"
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
              <CurrencyInput
                name="amount"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="0.00"
                required
              />
            </label>
            <SavingsPeriodFields />
          </ActionForm>
        )
      ) : (
        <ActionForm action={createOtherSaving} submit="Record saving" className="stack add-savings-fields">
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
            <CurrencyInput
              name="amount"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="0.00"
              required
            />
          </label>
          <SavingsPeriodFields />
          <label className="grid gap-1.5 text-sm font-medium add-savings-full">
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
