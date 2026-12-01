import { ActionForm } from "@/components/common/ActionForm";
import { DeleteButton, EditButton } from "@/components/common/Buttons";
import { CurrencyInput } from "@/components/common/CurrencyInput";
import { CurrentPasswordField } from "@/components/common/CurrentPasswordField";
import { DebtFormDialog } from "@/components/finance/DebtFormDialog";
import { DebtManagementTabs } from "@/components/finance/DebtManagementTabs";
import {
  deleteDebt,
  recordDebtPayment,
  updateDebt,
} from "@/app/dashboard/actions";
import { money } from "@/lib/api";
import type { Debt, DebtDirection } from "@app/types";

function formatDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

function DebtRecord({
  debt,
  today,
  isAdmin,
}: {
  debt: Debt;
  today: string;
  isAdmin: boolean;
}) {
  const counterpartyLabel = debt.direction === "borrowed" ? "Lender" : "Borrower";
  const settled = Number(debt.balance) === 0;

  return (
    <article className="rounded-xl border border-[var(--line)] p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="font-semibold">{debt.title}</h4>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                settled
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-900"
              }`}
            >
              {settled ? "Settled" : "Active"}
            </span>
          </div>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {counterpartyLabel}: {debt.counterparty}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <EditButton title={`Edit ${debt.title}`}>
            <ActionForm
              action={updateDebt.bind(null, debt.id)}
              submit="Save changes"
            >
              <label className="grid gap-1.5 text-sm font-medium">
                Name or purpose
                <input
                  name="title"
                  defaultValue={debt.title}
                  minLength={2}
                  maxLength={120}
                  required
                />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">
                {counterpartyLabel}
                <input
                  name="counterparty"
                  defaultValue={debt.counterparty}
                  minLength={2}
                  maxLength={120}
                  required
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-medium">
                  Start date
                  <input
                    name="startDate"
                    type="date"
                    defaultValue={debt.startDate.slice(0, 10)}
                    required
                  />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  Due date
                  <input
                    name="dueDate"
                    type="date"
                    defaultValue={debt.dueDate?.slice(0, 10) ?? ""}
                  />
                </label>
              </div>
              <label className="grid gap-1.5 text-sm font-medium">
                Annual interest rate (%)
                <input
                  name="annualInterestRate"
                  type="number"
                  min="0"
                  max="999.99"
                  step="0.01"
                  defaultValue={debt.annualInterestRate ?? ""}
                />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">
                Notes
                <textarea
                  name="description"
                  rows={2}
                  maxLength={500}
                  defaultValue={debt.description ?? ""}
                />
              </label>
              <CurrentPasswordField />
            </ActionForm>
          </EditButton>
          {isAdmin && (
            <DeleteButton
              action={deleteDebt.bind(null, debt.id)}
              what={debt.title}
            />
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-3 rounded-lg bg-[color-mix(in_srgb,var(--primary)_5%,var(--surface))] p-3 sm:grid-cols-3">
        <div>
          <p className="text-xs text-[var(--muted)]">Original amount</p>
          <p className="mt-1 font-semibold">
            {money(Number(debt.principalAmount))}
          </p>
        </div>
        <div>
          <p className="text-xs text-[var(--muted)]">Remaining balance</p>
          <p className="mt-1 font-semibold">{money(Number(debt.balance))}</p>
        </div>
        <div>
          <p className="text-xs text-[var(--muted)]">Due date</p>
          <p className="mt-1 font-semibold">
            {debt.dueDate ? formatDate(debt.dueDate) : "Not set"}
            {debt.dueDate && debt.dueDate < today && !settled ? (
              <span className="ml-2 text-xs font-medium text-red-700">
                Overdue
              </span>
            ) : null}
          </p>
        </div>
      </div>
      {(debt.annualInterestRate !== null || debt.description) && (
        <div className="mt-3 space-y-1 text-sm text-[var(--muted)]">
          {debt.annualInterestRate !== null && (
            <p>Annual interest: {Number(debt.annualInterestRate).toFixed(2)}%</p>
          )}
          {debt.description && <p>{debt.description}</p>}
        </div>
      )}

      <details className="mt-4 border-t border-[var(--line)] pt-3">
        <summary className="cursor-pointer text-sm font-semibold">
          Payment history ({debt.payments.length})
        </summary>
        {debt.payments.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">
            No payments recorded yet.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--line)]">
            {debt.payments.map((payment) => (
              <li
                key={payment.id}
                className="flex flex-wrap justify-between gap-2 py-2 text-sm"
              >
                <span>
                  {formatDate(payment.date)}
                  {payment.note && (
                    <span className="ml-2 text-[var(--muted)]">
                      {payment.note}
                    </span>
                  )}
                </span>
                <strong>{money(Number(payment.amount))}</strong>
              </li>
            ))}
          </ul>
        )}
      </details>

      {!settled && (
        <details className="mt-3">
          <summary className="cursor-pointer text-sm font-semibold text-[var(--primary)]">
            Record a payment
          </summary>
          <ActionForm
            action={recordDebtPayment.bind(null, debt.id)}
            submit="Save payment"
            className="mt-3 grid gap-3 rounded-lg border border-[var(--line)] p-3 sm:grid-cols-2"
          >
            <label className="grid gap-1.5 text-sm font-medium">
              Payment amount
              <CurrencyInput
                name="amount"
                type="number"
                min="0.01"
                max={Number(debt.balance)}
                step="0.01"
                required
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Payment date
              <input name="date" type="date" defaultValue={today} required />
            </label>
            <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">
              Note <span className="optional">(optional)</span>
              <input name="note" maxLength={500} />
            </label>
          </ActionForm>
        </details>
      )}
    </article>
  );
}

export function DebtManagementSection({
  debts,
  today,
  isAdmin,
}: {
  debts: Debt[];
  today: string;
  isAdmin: boolean;
}) {
  const borrowed = debts.filter((debt) => debt.direction === "borrowed");
  const lent = debts.filter((debt) => debt.direction === "lent");
  const activeDebts = debts.filter((debt) => Number(debt.balance) > 0);
  const totalBorrowed = borrowed.reduce(
    (total, debt) => total + Number(debt.balance),
    0,
  );
  const totalLent = lent.reduce(
    (total, debt) => total + Number(debt.balance),
    0,
  );
  const netExposure = totalBorrowed - totalLent;
  const currentMonth = today.slice(0, 7);
  const monthlyPayments = debts
    .flatMap((debt) => debt.payments)
    .filter((payment) => payment.date.startsWith(currentMonth))
    .reduce((total, payment) => total + Number(payment.amount), 0);
  const upcomingDue = activeDebts
    .filter((debt) => debt.dueDate)
    .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!))
    .slice(0, 5);

  function renderDirection(direction: DebtDirection, records: Debt[]) {
    const title = direction === "borrowed" ? "I owe" : "Owed to me";

    return (
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-semibold">{title}</h3>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-[var(--muted)]">
              {records.length} {records.length === 1 ? "record" : "records"}
            </span>
            <DebtFormDialog direction={direction} today={today} />
          </div>
        </div>
        {records.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--line)] p-5 text-sm text-[var(--muted)]">
            No records yet. Use the button to add one.
          </p>
        ) : (
          records.map((debt) => (
            <DebtRecord
              key={debt.id}
              debt={debt}
              today={today}
              isAdmin={isAdmin}
            />
          ))
        )}
      </section>
    );
  }

  return (
    <section
      id="debt"
      className="scroll-mt-8 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-sm sm:p-7"
      aria-label="Debt management"
    >
      <p className="eyebrow">FINANCIAL TRACKING</p>
      <div className="mt-2">
        <h2 className="text-2xl font-bold tracking-tight">Debt management</h2>
        <p className="mt-2 max-w-3xl text-sm text-[var(--muted)]">
          Keep track of loans and repayments, whether you owe money or someone
          owes you.
        </p>
      </div>
      <DebtManagementTabs
        overview={
          <div className="space-y-6">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-xl border border-[var(--line)] p-4">
                <p className="text-sm text-[var(--muted)]">I owe</p>
                <p className="mt-2 text-xl font-bold">{money(totalBorrowed)}</p>
              </div>
              <div className="rounded-xl border border-[var(--line)] p-4">
                <p className="text-sm text-[var(--muted)]">Owed to me</p>
                <p className="mt-2 text-xl font-bold">{money(totalLent)}</p>
              </div>
              <div className="rounded-xl border border-[var(--line)] p-4">
                <p className="text-sm text-[var(--muted)]">Net position</p>
                <p className="mt-2 text-xl font-bold">
                  {netExposure === 0
                    ? money(0)
                    : `${netExposure > 0 ? "You owe" : "You are owed"} ${money(Math.abs(netExposure))}`}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--line)] p-4">
                <p className="text-sm text-[var(--muted)]">
                  Payments this month
                </p>
                <p className="mt-2 text-xl font-bold">
                  {money(monthlyPayments)}
                </p>
              </div>
            </div>

            <section className="rounded-xl border border-[var(--line)] p-4 sm:p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <h3 className="font-semibold">Upcoming due dates</h3>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    Active loans with a due date, including overdue items.
                  </p>
                </div>
                <span className="text-sm text-[var(--muted)]">
                  {activeDebts.length} active{" "}
                  {activeDebts.length === 1 ? "record" : "records"}
                </span>
              </div>
              {upcomingDue.length === 0 ? (
                <p className="mt-4 text-sm text-[var(--muted)]">
                  No due dates to show.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[var(--line)]">
                  {upcomingDue.map((debt) => (
                    <li
                      key={debt.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <p className="font-medium">{debt.title}</p>
                        <p className="mt-0.5 text-sm text-[var(--muted)]">
                          {debt.direction === "borrowed"
                            ? "I owe"
                            : "Owed to me"}{" "}
                          · {debt.counterparty}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">
                          {money(Number(debt.balance))}
                        </p>
                        <p
                          className={`mt-0.5 text-sm ${
                            debt.dueDate! < today
                              ? "font-medium text-red-700"
                              : "text-[var(--muted)]"
                          }`}
                        >
                          {debt.dueDate! < today ? "Overdue · " : ""}
                          {formatDate(debt.dueDate!)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        }
        borrowed={renderDirection("borrowed", borrowed)}
        lent={renderDirection("lent", lent)}
      />
    </section>
  );
}
