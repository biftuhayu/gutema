"use client";

import { useCallback, useId, useRef, useState } from "react";
import { ActionForm } from "@/components/common/ActionForm";
import { CurrentPasswordField } from "@/components/common/CurrentPasswordField";
import { CurrencyInput } from "@/components/common/CurrencyInput";
import {
  addSavingsContribution,
  createOtherSaving,
  createSavingsGoal,
  updateSavingsGoal,
} from "@/app/dashboard/actions";
import { SavingsAccountLogoPicker } from "@/components/savings/SavingsAccountLogoPicker";
import type { SavingsGoal } from "@app/types";
import { EditDialogContext } from "../common/EditDialogContext";

type GoalOption = { id: number; name: string };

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
        className="btn flex w-fit items-center gap-2"
        type="button"
        aria-haspopup="dialog"
        aria-controls={dialogId}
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
        Add account
      </button>
      <dialog
        ref={dialogRef}
        id={dialogId}
        className="profile-dialog add-account-dialog"
        aria-labelledby={`${dialogId}-title`}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDialog();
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
        className="btn flex w-fit items-center gap-2"
        type="button"
        aria-haspopup="dialog"
        aria-controls={dialogId}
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
        Add saving
      </button>
      <dialog
        ref={dialogRef}
        id={dialogId}
        className="profile-dialog"
        aria-labelledby={`${dialogId}-title`}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDialog();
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
        <p className="section-copy mb-5">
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
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const closeDialog = useCallback(() => dialogRef.current?.close(), []);
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? 0);
  const selectedAccount =
    accounts.find((account) => account.id === accountId) ?? accounts[0];

  return (
    <>
      <button
        className="btn flex w-fit items-center gap-2"
        type="button"
        aria-haspopup="dialog"
        aria-controls={dialogId}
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
        Add savings plan
      </button>
      <dialog
        ref={dialogRef}
        id={dialogId}
        className="profile-dialog"
        aria-labelledby={`${dialogId}-title`}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDialog();
        }}
      >
        <div className="profile-dialog-heading">
          <div>
            <p className="eyebrow">SAVINGS PLAN</p>
            <h2 id={`${dialogId}-title`}>Create a savings plan</h2>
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
        <EditDialogContext.Provider value={closeDialog}>
          {selectedAccount ? (
            <>
              <label className="mb-4 grid gap-1.5 text-sm font-medium">
                Goal name
                <select
                  className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
                  value={selectedAccount.id}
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
              <ActionForm
                key={selectedAccount.id}
                action={updateSavingsGoal.bind(null, selectedAccount.id)}
                submit="Create plan"
              >
                <label className="grid gap-1.5 text-sm font-medium">
                  Target amount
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
                  Target date{" "}
                  <span className="font-normal text-[var(--muted)]">
                    (optional)
                  </span>
                  <input
                    className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
                    name="targetDate"
                    type="date"
                    defaultValue={selectedAccount.targetDate ?? ""}
                  />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  Note{" "}
                  <span className="font-normal text-[var(--muted)]">
                    (optional)
                  </span>
                  <input
                    className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
                    name="description"
                    placeholder="What are you saving for?"
                    defaultValue={selectedAccount.description ?? ""}
                  />
                </label>
                <CurrentPasswordField />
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
              <CurrencyInput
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
