import { ActionForm } from "@/components/common/ActionForm";
import { DeleteButton, EditButton } from "@/components/common/Buttons";
import { CurrentPasswordField } from "@/components/common/CurrentPasswordField";
import { GraphExpandButton } from "@/components/common/GraphExpandButton";
import { CurrencyInput } from "@/components/common/CurrencyInput";
import { InvestmentDialog } from "@/components/finance/InvestmentDialog";
import { deleteInvestment, updateInvestment } from "@/app/dashboard/actions";
import { money } from "@/lib/api";
import type { Investment } from "@app/types";
import {
  investmentStatusLabels,
  investmentStatusOptions,
  investmentTypeLabels,
  investmentTypeOptions,
} from "./investment-options";

function formatDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

function changePercent(investment: Investment) {
  const invested = Number(investment.investedAmount);
  if (invested <= 0) return null;
  return ((Number(investment.currentValue) - invested) / invested) * 100;
}

export function InvestmentSection({
  investments,
  today,
  isAdmin,
}: {
  investments: Investment[];
  today: string;
  isAdmin: boolean;
}) {
  const totalInvested = investments.reduce(
    (total, investment) => total + Number(investment.investedAmount),
    0,
  );
  const currentPortfolioValue = investments.reduce(
    (total, investment) => total + Number(investment.currentValue),
    0,
  );
  const valueChange = currentPortfolioValue - totalInvested;
  const returnPercent =
    totalInvested > 0 ? (valueChange / totalInvested) * 100 : null;
  const activeCount = investments.filter(
    (investment) => investment.status === "active",
  ).length;
  const chartMaximum = Math.max(
    0,
    ...investments.flatMap((investment) => [
      Number(investment.investedAmount),
      Number(investment.currentValue),
    ]),
  );

  return (
    <section
      id="investment"
      className="scroll-mt-8 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-sm sm:p-7"
      aria-labelledby="investment-heading"
    >
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">INVESTMENT TRACKING</p>
          <h2 id="investment-heading">Portfolio summary</h2>
          <p className="mt-1 max-w-2xl text-sm text-[var(--muted)]">
            Register initiatives, update their current value, and monitor
            progress over time.
          </p>
        </div>
        <InvestmentDialog today={today} />
      </header>

      <div className="investment-metrics" aria-label="Investment summary">
        <article className="investment-metric">
          <span>Total invested</span>
          <strong>{money(totalInvested)}</strong>
        </article>
        <article className="investment-metric">
          <span>Current portfolio value</span>
          <strong>{money(currentPortfolioValue)}</strong>
        </article>
        <article className="investment-metric">
          <span>Change in value</span>
          <strong
            className={
              valueChange < 0 ? "text-[var(--bad)]" : "text-[var(--good)]"
            }
          >
            {money(valueChange)}
            {returnPercent === null
              ? ""
              : ` (${returnPercent >= 0 ? "+" : ""}${returnPercent.toFixed(1)}%)`}
          </strong>
        </article>
        <article className="investment-metric">
          <span>Active initiatives</span>
          <strong>{activeCount}</strong>
        </article>
      </div>

      <section
        className="investment-analysis mt-6"
        aria-labelledby="investment-analysis-heading"
        data-expandable-graph
      >
        <header className="graph-card-heading">
          <div>
            <p className="eyebrow">VALUE COMPARISON</p>
            <h3 id="investment-analysis-heading">Invested vs. current value</h3>
            <p className="section-copy">
              Update an initiative’s current value to keep this analysis up to
              date.
            </p>
          </div>
          <GraphExpandButton viewName="investment analysis" />
        </header>
        {investments.length === 0 ? (
          <p className="empty mt-4">
            Register an investment to start tracking portfolio performance.
          </p>
        ) : (
          <>
            <div className="investment-chart-legend" aria-label="Chart legend">
              <span>
                <i className="investment-invested-swatch" />
                Invested
              </span>
              <span>
                <i className="investment-current-swatch" />
                Current value
              </span>
            </div>
            <div className="investment-chart-list">
              {investments.map((investment) => {
                const invested = Number(investment.investedAmount);
                const current = Number(investment.currentValue);
                const investedWidth =
                  chartMaximum > 0 ? (invested / chartMaximum) * 100 : 0;
                const currentWidth =
                  chartMaximum > 0 ? (current / chartMaximum) * 100 : 0;

                return (
                  <article
                    className="investment-chart-row"
                    key={investment.id}
                    aria-label={`${investment.title}: ${money(invested)} invested, ${money(current)} current value`}
                  >
                    <div className="investment-chart-row-heading">
                      <strong>{investment.title}</strong>
                      <span>{investmentStatusLabels[investment.status]}</span>
                    </div>
                    <div className="investment-chart-measure">
                      <span>Invested</span>
                      <div className="investment-chart-track">
                        <div
                          className="investment-chart-bar investment-invested-bar"
                          style={{ width: `${investedWidth}%` }}
                        />
                      </div>
                      <strong>{money(invested)}</strong>
                    </div>
                    <div className="investment-chart-measure">
                      <span>Current</span>
                      <div className="investment-chart-track">
                        <div
                          className="investment-chart-bar investment-current-bar"
                          style={{ width: `${currentWidth}%` }}
                        />
                      </div>
                      <strong>{money(current)}</strong>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>

      <section
        className="investment-register investment-management-maximizable-card mt-6"
        aria-labelledby="investment-register-heading"
        data-expandable-graph
      >
        <header className="investment-register-heading">
          <div>
            <h3 id="investment-register-heading">Investment initiatives</h3>
            <p className="section-copy">
              Update valuations and statuses as each initiative progresses.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <GraphExpandButton viewName="investment initiatives" />
            <span className="investment-register-count">
              {investments.length}{" "}
              {investments.length === 1 ? "initiative" : "initiatives"}
            </span>
          </div>
        </header>
        {investments.length === 0 ? (
          <p className="empty mt-4">No investment initiatives registered.</p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--line)]">
            <table className="w-full min-w-[980px] border-collapse text-left text-sm">
              <caption className="sr-only">
                Registered investment initiatives
              </caption>
              <thead className="bg-[color-mix(in_srgb,var(--primary)_6%,var(--surface))] text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Initiative
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Provider
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Started
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Invested
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Current value
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Change
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {investments.map((investment) => {
                  const invested = Number(investment.investedAmount);
                  const current = Number(investment.currentValue);
                  const change = current - invested;
                  const percent = changePercent(investment);

                  return (
                    <tr key={investment.id}>
                      <th scope="row" className="px-4 py-3 font-semibold">
                        <span className="block">{investment.title}</span>
                        <span className="mt-1 block text-xs font-normal text-[var(--muted)]">
                          {investmentTypeLabels[investment.type]}
                        </span>
                      </th>
                      <td className="px-4 py-3 text-[var(--muted)]">
                        {investment.provider || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`investment-status is-${investment.status}`}
                        >
                          {investmentStatusLabels[investment.status]}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[var(--muted)]">
                        {formatDate(investment.startDate)}
                        {investment.targetDate && (
                          <span className="mt-1 block text-xs">
                            Review {formatDate(investment.targetDate)}
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium">
                        {money(invested)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium">
                        {money(current)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={
                            change < 0
                              ? "font-semibold text-[var(--bad)]"
                              : "font-semibold text-[var(--good)]"
                          }
                        >
                          {money(change)}
                        </span>
                        {percent !== null && (
                          <span className="mt-1 block text-xs text-[var(--muted)]">
                            {percent >= 0 ? "+" : ""}
                            {percent.toFixed(1)}%
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 align-middle">
                        <div className="flex flex-wrap items-center gap-2">
                          <EditButton
                            title={`Edit ${investment.title}`}
                            eyebrow=""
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
                              action={updateInvestment.bind(
                                null,
                                investment.id,
                              )}
                              submit="Save changes"
                              className="stack investment-edit-form"
                            >
                              <label className="grid gap-1.5 text-sm font-medium">
                                <span className="investment-field-label">
                                  Initiative name
                                  <span
                                    className="required-field-marker"
                                    aria-hidden="true"
                                  >
                                    *
                                  </span>
                                </span>
                                <input
                                  name="title"
                                  defaultValue={investment.title}
                                  minLength={2}
                                  maxLength={120}
                                  required
                                />
                              </label>
                              <label className="grid gap-1.5 text-sm font-medium">
                                <span className="investment-field-label">
                                  Investment type
                                  <span
                                    className="required-field-marker"
                                    aria-hidden="true"
                                  >
                                    *
                                  </span>
                                </span>
                                <select
                                  name="type"
                                  defaultValue={investment.type}
                                  required
                                >
                                  {investmentTypeOptions.map(
                                    ({ value, label }) => (
                                      <option key={value} value={value}>
                                        {label}
                                      </option>
                                    ),
                                  )}
                                </select>
                              </label>
                              <label className="grid gap-1.5 text-sm font-medium">
                                Provider or partner
                                <input
                                  name="provider"
                                  defaultValue={investment.provider ?? ""}
                                  maxLength={120}
                                />
                              </label>
                              <label className="grid gap-1.5 text-sm font-medium">
                                <span className="investment-field-label">
                                  Status
                                  <span
                                    className="required-field-marker"
                                    aria-hidden="true"
                                  >
                                    *
                                  </span>
                                </span>
                                <select
                                  name="status"
                                  defaultValue={investment.status}
                                  required
                                >
                                  {investmentStatusOptions.map(
                                    ({ value, label }) => (
                                      <option key={value} value={value}>
                                        {label}
                                      </option>
                                    ),
                                  )}
                                </select>
                              </label>
                              <label className="grid gap-1.5 text-sm font-medium">
                                <span className="investment-field-label">
                                  Amount invested
                                  <span
                                    className="required-field-marker"
                                    aria-hidden="true"
                                  >
                                    *
                                  </span>
                                </span>
                                <CurrencyInput
                                  name="investedAmount"
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  defaultValue={invested}
                                  required
                                />
                              </label>
                              <label className="grid gap-1.5 text-sm font-medium">
                                <span className="investment-field-label">
                                  Current value
                                  <span
                                    className="required-field-marker"
                                    aria-hidden="true"
                                  >
                                    *
                                  </span>
                                </span>
                                <CurrencyInput
                                  name="currentValue"
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  defaultValue={current}
                                  required
                                />
                              </label>
                              <label className="grid gap-1.5 text-sm font-medium">
                                <span className="investment-field-label">
                                  Start date
                                  <span
                                    className="required-field-marker"
                                    aria-hidden="true"
                                  >
                                    *
                                  </span>
                                </span>
                                <input
                                  name="startDate"
                                  type="date"
                                  defaultValue={investment.startDate.slice(
                                    0,
                                    10,
                                  )}
                                  required
                                />
                              </label>
                              <label className="grid gap-1.5 text-sm font-medium">
                                Expected review or exit date
                                <input
                                  name="targetDate"
                                  type="date"
                                  defaultValue={
                                    investment.targetDate?.slice(0, 10) ?? ""
                                  }
                                />
                              </label>
                              <label className="grid gap-1.5 text-sm font-medium">
                                Notes
                                <textarea
                                  name="description"
                                  rows={2}
                                  maxLength={500}
                                  defaultValue={investment.description ?? ""}
                                />
                              </label>
                              <CurrentPasswordField />
                            </ActionForm>
                          </EditButton>
                          {isAdmin && (
                            <DeleteButton
                              action={deleteInvestment.bind(
                                null,
                                investment.id,
                              )}
                              what={`investment "${investment.title}"`}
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
                                  <path d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13M10 11v5m4-5v5" />
                                </svg>
                              }
                            />
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="border-t border-[var(--line)] bg-[color-mix(in_srgb,var(--primary)_3%,var(--surface))]">
                <tr>
                  <th
                    scope="row"
                    colSpan={4}
                    className="px-4 py-3 text-right font-semibold"
                  >
                    Portfolio totals
                  </th>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold">
                    {money(totalInvested)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold">
                    {money(currentPortfolioValue)}
                  </td>
                  <td
                    className={`whitespace-nowrap px-4 py-3 font-semibold ${
                      valueChange < 0
                        ? "text-[var(--bad)]"
                        : "text-[var(--good)]"
                    }`}
                  >
                    {money(valueChange)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}
