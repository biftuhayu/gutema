import { ActionForm } from "@/components/common/ActionForm";
import { DeleteButton, EditButton } from "@/components/common/Buttons";
import { CurrencyInput } from "@/components/common/CurrencyInput";
import { CurrentPasswordField } from "@/components/common/CurrentPasswordField";
import { DebtFormDialog } from "@/components/finance/DebtFormDialog";
import {
  DebtManagementTabs,
  DebtSourceTabs,
} from "@/components/finance/DebtManagementTabs";
import { debtSources } from "@/components/finance/debtSources";
import {
  deleteDebt,
  recordDebtPayment,
  updateDebt,
} from "@/app/dashboard/actions";
import { money } from "@/lib/api";
import type { Debt, DebtDirection, EdirName } from "@app/types";

function formatDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

function formatCompactAmount(value: number) {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function calculateAccruedInterest(
  balance: number,
  annualInterestRate: number | null,
  startDate: string,
  today: string,
) {
  if (annualInterestRate === null || annualInterestRate <= 0) return 0;

  const start = new Date(`${startDate.slice(0, 10)}T00:00:00Z`);
  const end = new Date(`${today.slice(0, 10)}T00:00:00Z`);
  if (
    !Number.isFinite(start.getTime()) ||
    !Number.isFinite(end.getTime()) ||
    end <= start
  ) {
    return 0;
  }

  const elapsedDays = (end.getTime() - start.getTime()) / 86_400_000;
  const accrued = balance * (annualInterestRate / 100) * (elapsedDays / 365);
  return Math.max(0, Math.round(accrued * 100) / 100);
}

function DebtRecord({
  debt,
  penaltyRate,
  today,
  isAdmin,
}: {
  debt: Debt;
  penaltyRate: number | null;
  today: string;
  isAdmin: boolean;
}) {
  const isMissedContribution = debt.source === "missed_contribution";
  const counterpartyLabel = isMissedContribution
    ? "Edir"
    : debt.direction === "borrowed"
      ? "Lender"
      : "Borrower";
  const rateLabel = isMissedContribution
    ? "Penalty after due date"
    : "Annual interest";
  const displayRate = isMissedContribution
    ? penaltyRate
    : debt.annualInterestRate;
  const settled = Number(debt.balance) === 0;
  const accruedInterest = calculateAccruedInterest(
    Number(debt.balance),
    isMissedContribution ? null : debt.annualInterestRate,
    debt.startDate,
    today,
  );
  const balanceWithInterest =
    Math.round((Number(debt.balance) + accruedInterest) * 100) / 100;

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
        <div className="debt-record-actions">
          <EditButton
            key={`edit-${debt.id}`}
            title={`Edit ${debt.title}`}
            eyebrow=""
            dialogClassName="debt-edit-dialog"
            buttonClassName="link action-link"
            buttonIcon={
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m15 5 4 4M4 20l4-.8L19.6 7.6a2.1 2.1 0 0 0-3-3L5 16.2 4 20Z" />
              </svg>
            }
          >
            <ActionForm
              action={updateDebt.bind(null, debt.id)}
              submit="Save changes"
              className="stack debt-edit-form"
            >
              {isMissedContribution && (
                <input
                  key="missed-source-value"
                  type="hidden"
                  name="source"
                  value={debt.source ?? "missed_contribution"}
                />
              )}
              <div className="debt-edit-primary-fields">
                <label className="debt-edit-name-field grid gap-1.5 text-sm font-medium">
                  Name or purpose
                  {isMissedContribution && (
                    <input
                      key="missed-title-value"
                      type="hidden"
                      name="title"
                      value={debt.title}
                    />
                  )}
                  <input
                    key={
                      isMissedContribution
                        ? "missed-title-display"
                        : "editable-debt-title"
                    }
                    name={isMissedContribution ? undefined : "title"}
                    defaultValue={debt.title}
                    minLength={2}
                    maxLength={120}
                    required
                    disabled={isMissedContribution}
                  />
                </label>
                {debt.direction === "borrowed" && !isMissedContribution && (
                  <label className="debt-edit-source-field grid gap-1.5 text-sm font-medium">
                    Source
                    <select
                      name="source"
                      defaultValue={debt.source ?? "people"}
                      required
                    >
                      {debtSources.map(({ id, label }) => (
                        <option key={id} value={id}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="debt-edit-counterparty-field grid gap-1.5 text-sm font-medium">
                  {counterpartyLabel}
                  {isMissedContribution && (
                    <input
                      key="edir-counterparty-value"
                      type="hidden"
                      name="counterparty"
                      value={debt.counterparty}
                    />
                  )}
                  <input
                    key={
                      isMissedContribution
                        ? "edir-counterparty-display"
                        : "editable-debt-counterparty"
                    }
                    name={isMissedContribution ? undefined : "counterparty"}
                    defaultValue={debt.counterparty}
                    minLength={2}
                    maxLength={120}
                    required
                    disabled={isMissedContribution}
                  />
                </label>
              </div>
              <div className="debt-edit-details-fields">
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
                {isMissedContribution ? (
                  <input
                    type="hidden"
                    name="annualInterestRate"
                    value={debt.annualInterestRate ?? ""}
                  />
                ) : (
                  <label className="debt-edit-interest-field grid gap-1.5 text-sm font-medium">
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
                )}
              </div>
              <label className="debt-edit-full grid gap-1.5 text-sm font-medium">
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
              key={`delete-${debt.id}`}
              action={deleteDebt.bind(null, debt.id)}
              what={debt.title}
              buttonIcon={
                <svg
                  key={`delete-icon-${debt.id}`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3" />
                </svg>
              }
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
          <p className="mt-1 font-semibold">{money(balanceWithInterest)}</p>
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
      {(displayRate !== null || debt.description) && (
        <div className="mt-3 space-y-1 text-sm text-[var(--muted)]">
          {displayRate !== null && (
            <p>
              {rateLabel}: {Number(displayRate).toFixed(2)}%
            </p>
          )}
          {accruedInterest > 0 && (
            <p>Accrued interest: {money(accruedInterest)}</p>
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
            className="debt-payment-form mt-3 grid gap-3 rounded-lg border border-[var(--line)] p-3 sm:grid-cols-2 lg:grid-cols-4"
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
            <label className="grid gap-1.5 text-sm font-medium sm:col-span-2 lg:col-span-1">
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
  edirNames,
  today,
  isAdmin,
}: {
  debts: Debt[];
  edirNames: EdirName[];
  today: string;
  isAdmin: boolean;
}) {
  const overduePenaltyRates = new Map<number, number | null>();
  for (const edirName of edirNames) {
    overduePenaltyRates.set(edirName.id, edirName.defaultOverduePenaltyRate);
  }
  function penaltyRateFor(debt: Debt) {
    if (debt.edirNameId === null) return null;
    return overduePenaltyRates.get(debt.edirNameId) ?? null;
  }
  const borrowed = debts.filter((debt) => debt.direction === "borrowed");
  const lent = debts.filter((debt) => debt.direction === "lent");
  const totalWithInterest = (debt: Debt) =>
    Math.round(
      (Number(debt.balance) +
        calculateAccruedInterest(
          Number(debt.balance),
          debt.source === "missed_contribution"
            ? null
            : debt.annualInterestRate,
          debt.startDate,
          today,
        )) *
        100,
    ) / 100;
  const totalBorrowed = borrowed.reduce(
    (total, debt) => total + totalWithInterest(debt),
    0,
  );
  const totalLent = lent.reduce(
    (total, debt) => total + totalWithInterest(debt),
    0,
  );
  const netExposure = totalBorrowed - totalLent;
  const currentMonth = today.slice(0, 7);
  const monthlyPayments = debts
    .flatMap((debt) => debt.payments)
    .filter((payment) => payment.date.startsWith(currentMonth))
    .reduce((total, payment) => total + Number(payment.amount), 0);
  const paymentTotalsByMonth = new Map<string, number>();
  for (const payment of debts.flatMap((debt) => debt.payments)) {
    const month = payment.date.slice(0, 7);
    paymentTotalsByMonth.set(
      month,
      (paymentTotalsByMonth.get(month) ?? 0) + Number(payment.amount),
    );
  }
  const [referenceYear, referenceMonth] = currentMonth.split("-").map(Number);
  const paymentTrend = Array.from({ length: 6 }, (_, index) => {
    const monthDate = new Date(
      Date.UTC(referenceYear, referenceMonth - 6 + index, 1),
    );
    const month = monthDate.toISOString().slice(0, 7);
    return {
      month,
      label: new Intl.DateTimeFormat("en-US", {
        month: "short",
        year: "2-digit",
        timeZone: "UTC",
      }).format(monthDate),
      total: paymentTotalsByMonth.get(month) ?? 0,
    };
  });
  const maxPaymentTotal = Math.max(
    1,
    ...paymentTrend.map(({ total }) => total),
  );
  const maxDebtAmount = Math.max(
    1,
    ...debts.flatMap((debt) => [
      Number(debt.principalAmount),
      Number(debt.balance),
    ]),
  );

  function renderDirection(direction: DebtDirection, records: Debt[]) {
    return (
      <section className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-end gap-2">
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
        ) : direction === "borrowed" ? (
          <DebtSourceTabs
            sources={debtSources.map(({ id, label }) => {
              const sourceRecords = records.filter(
                (debt) => (debt.source ?? "people") === id,
              );
              return {
                id,
                label,
                count: sourceRecords.length,
                content:
                  sourceRecords.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[var(--line)] p-5 text-sm text-[var(--muted)]">
                      No records in this category yet.
                    </p>
                  ) : (
                    sourceRecords.map((debt) => (
                      <DebtRecord
                        key={debt.id}
                        debt={debt}
                        penaltyRate={penaltyRateFor(debt)}
                        today={today}
                        isAdmin={isAdmin}
                      />
                    ))
                  ),
              };
            })}
          />
        ) : (
          records.map((debt) => (
            <DebtRecord
              key={debt.id}
              debt={debt}
              penaltyRate={penaltyRateFor(debt)}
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
      className="scroll-mt-8 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3 shadow-sm sm:p-4"
      aria-label="Debt management"
    >
      <DebtManagementTabs
        overview={
          <div className="space-y-6">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-xl border border-[var(--line)] p-4">
                <p className="text-sm text-[var(--muted)]">I owe</p>
                <p className="mt-2 text-xl font-bold">{money(totalBorrowed)}</p>
              </div>
              <div className="rounded-xl border border-[var(--line)] p-4">
                <p className="text-sm text-[var(--muted)]">I lent </p>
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

            <div className="debt-overview-charts">
              <section className="debt-overview-chart-card">
                <header className="debt-overview-chart-heading">
                  <div>
                    <p className="eyebrow">BALANCE COMPARISON</p>
                    <h3 className="font-semibold">I owe vs I lent</h3>
                    <p className="section-copy">
                      Remaining balances across all debt records.
                    </p>
                  </div>
                </header>
                <div className="finance-kpi-chart">
                  {[
                    {
                      label: "I owe",
                      value: totalBorrowed,
                      className: "debt-balance-owed",
                    },
                    {
                      label: "I lent",
                      value: totalLent,
                      className: "debt-balance-lent",
                    },
                  ].map(({ label, value, className }) => (
                    <div className={`finance-kpi-row ${className}`} key={label}>
                      <div className="finance-kpi-row-heading">
                        <span>{label}</span>
                        <strong>{money(value)}</strong>
                      </div>
                      <div className="finance-kpi-track">
                        <span
                          style={{
                            width:
                              value > 0
                                ? `${Math.max(2, (value / Math.max(totalBorrowed, totalLent)) * 100)}%`
                                : "0%",
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="debt-overview-chart-card">
                <header className="debt-overview-chart-heading">
                  <div>
                    <p className="eyebrow">PAYMENT TREND</p>
                    <h3 className="font-semibold">Payments over time</h3>
                    <p className="section-copy">
                      Monthly repayments in ETB over the last six months.
                    </p>
                  </div>
                </header>
                <div
                  className="debt-payment-chart"
                  aria-label="Payments by month"
                >
                  {paymentTrend.map(({ month, label, total }) => (
                    <div
                      className="debt-payment-column"
                      key={month}
                      title={`${label}: ${money(total)}`}
                    >
                      <span className="debt-payment-value" aria-hidden="true">
                        {formatCompactAmount(total)}
                      </span>
                      <div className="debt-payment-track" aria-hidden="true">
                        <span
                          style={{
                            height: total
                              ? `${Math.max(3, (total / maxPaymentTotal) * 100)}%`
                              : "0%",
                          }}
                        />
                      </div>
                      <span className="debt-payment-month">{label}</span>
                      <span className="sr-only">
                        {label}: {money(total)} in payments
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="debt-overview-chart-card debt-overview-chart-wide">
                <header className="debt-overview-chart-heading">
                  <div>
                    <p className="eyebrow">RECORD COMPARISON</p>
                    <h3 className="font-semibold">
                      Original amount vs remaining balance
                    </h3>
                    <p className="section-copy">
                      Compare the starting and current balances for each debt.
                    </p>
                  </div>
                </header>
                {debts.length === 0 ? (
                  <p className="debt-overview-chart-empty">
                    Add a debt record to see its balance comparison.
                  </p>
                ) : (
                  <div className="debt-balance-chart">
                    {debts.map((debt) => (
                      <article
                        className="debt-balance-chart-item"
                        key={debt.id}
                      >
                        <header>
                          <strong>{debt.title}</strong>
                          <span>
                            {debt.direction === "borrowed" ? "I owe" : "I lent"}
                          </span>
                        </header>
                        {[
                          {
                            label: "Original",
                            value: Number(debt.principalAmount),
                            className: "original",
                          },
                          {
                            label: "Remaining",
                            value: totalWithInterest(debt),
                            className: "remaining",
                          },
                        ].map(({ label, value, className }) => (
                          <div
                            className={`debt-balance-chart-row ${className}`}
                            key={label}
                          >
                            <div>
                              <span>{label}</span>
                              <strong>{money(value)}</strong>
                            </div>
                            <div className="debt-balance-chart-track">
                              <span
                                style={{
                                  width: `${(value / maxDebtAmount) * 100}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        }
        borrowed={renderDirection("borrowed", borrowed)}
        lent={renderDirection("lent", lent)}
      />
    </section>
  );
}
