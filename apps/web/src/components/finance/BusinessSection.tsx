import { ActionForm } from "@/components/common/ActionForm";
import { DeleteButton, EditButton } from "@/components/common/Buttons";
import { CurrentPasswordField } from "@/components/common/CurrentPasswordField";
import { DataExportMenu, type ExportSection } from "@/components/common/DataExportMenu";
import { GraphExpandButton } from "@/components/common/GraphExpandButton";
import { CurrencyInput } from "@/components/common/CurrencyInput";
import {
  deleteBusinessInitiative,
  updateBusinessInitiative,
} from "@/app/dashboard/actions";
import { money } from "@/lib/api";
import type { BusinessInitiative } from "@app/types";
import { BusinessDialog } from "@/components/finance/BusinessDialog";
import {
  businessSectorLabels,
  businessSectorOptions,
  businessStatusLabels,
  businessStatusOptions,
} from "./business-options";

function BusinessEditIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 20h4l11-11a2.1 2.1 0 0 0-3-3L5 17v3Z" />
      <path d="m14.5 7.5 3 3" />
    </svg>
  );
}

function BusinessDeleteIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5" />
    </svg>
  );
}

function formatDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

export function BusinessSection({
  initiatives,
  today,
  isAdmin,
}: {
  initiatives: BusinessInitiative[];
  today: string;
  isAdmin: boolean;
}) {
  const totals = initiatives.reduce(
    (result, initiative) => ({
      capital: result.capital + Number(initiative.capitalInvested),
      revenue: result.revenue + Number(initiative.revenueToDate),
      costs: result.costs + Number(initiative.operatingCosts),
    }),
    { capital: 0, revenue: 0, costs: 0 },
  );
  const netProfit = totals.revenue - totals.costs;
  const activeCount = initiatives.filter(
    (initiative) => initiative.status === "active",
  ).length;
  const chartMaximum = Math.max(
    0,
    ...initiatives.flatMap((initiative) => [
      Number(initiative.revenueToDate),
      Number(initiative.operatingCosts),
    ]),
  );
  const businessExportSections: ExportSection[] = [
    {
      title: "Summary",
      columns: ["Metric", "Value"],
      rows: [
        ["Total businesses", initiatives.length],
        ["Active businesses", activeCount],
        ["Capital invested", totals.capital],
        ["Revenue to date", totals.revenue],
        ["Operating costs", totals.costs],
        ["Net profit", netProfit],
      ],
    },
    {
      title: "Businesses",
      columns: [
        "Business",
        "Sector",
        "Location",
        "Status",
        "Start date",
        "Capital invested",
        "Revenue to date",
        "Operating costs",
        "Net profit",
        "Notes",
      ],
      rows: initiatives.map((initiative) => [
        initiative.title,
        businessSectorLabels[initiative.sector],
        initiative.location ?? "",
        businessStatusLabels[initiative.status],
        initiative.startDate.slice(0, 10),
        Number(initiative.capitalInvested),
        Number(initiative.revenueToDate),
        Number(initiative.operatingCosts),
        Number(initiative.revenueToDate) - Number(initiative.operatingCosts),
        initiative.description ?? "",
      ]),
    },
  ];

  return (
    <section
      id="business"
      className="scroll-mt-8 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-sm sm:p-7"
      aria-labelledby="business-heading"
    >
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">BUSINESS OVERVIEW</p>
          <h2 id="business-heading" className="text-xl font-semibold">
            Business initiative tracking
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-[var(--muted)]">
            Register business details, monitor operating performance, and track
            revenue against costs.
          </p>
        </div>
        <BusinessDialog today={today} />
      </header>

      <div className="business-metrics" aria-label="Business summary">
        <article className="business-metric">
          <span>Total initiatives</span>
          <strong>{initiatives.length}</strong>
        </article>
        <article className="business-metric">
          <span>Active businesses</span>
          <strong>{activeCount}</strong>
        </article>
        <article className="business-metric">
          <span>Capital invested</span>
          <strong>{money(totals.capital)}</strong>
        </article>
        <article className="business-metric">
          <span>Revenue to date</span>
          <strong>{money(totals.revenue)}</strong>
        </article>
        <article className="business-metric">
          <span>Operating costs</span>
          <strong>{money(totals.costs)}</strong>
        </article>
        <article className="business-metric">
          <span>Net operating profit</span>
          <strong
            className={
              netProfit < 0 ? "text-[var(--bad)]" : "text-[var(--good)]"
            }
          >
            {money(netProfit)}
          </strong>
        </article>
      </div>

      <section
        className="business-analysis mt-6"
        aria-labelledby="business-analysis-heading"
        data-expandable-graph
      >
        <header className="graph-card-heading">
          <div>
            <p className="eyebrow">OPERATING PERFORMANCE</p>
            <h3 id="business-analysis-heading">Revenue vs. operating costs</h3>
            <p className="section-copy">
              Compare recorded revenue and costs for each business initiative.
            </p>
          </div>
          <GraphExpandButton viewName="business analysis" />
        </header>
        {initiatives.length === 0 ? (
          <p className="empty mt-4">
            Register a business to start tracking its performance.
          </p>
        ) : (
          <>
            <div className="business-chart-legend" aria-label="Chart legend">
              <span>
                <i className="business-revenue-swatch" />
                Revenue
              </span>
              <span>
                <i className="business-costs-swatch" />
                Operating costs
              </span>
            </div>
            <div className="business-chart-list">
              {initiatives.map((initiative) => {
                const revenue = Number(initiative.revenueToDate);
                const costs = Number(initiative.operatingCosts);
                const revenueWidth =
                  chartMaximum > 0 ? (revenue / chartMaximum) * 100 : 0;
                const costsWidth =
                  chartMaximum > 0 ? (costs / chartMaximum) * 100 : 0;
                const profit = revenue - costs;

                return (
                  <article
                    className="business-chart-row"
                    key={initiative.id}
                    aria-label={`${initiative.title}: ${money(revenue)} revenue, ${money(costs)} operating costs`}
                  >
                    <div className="business-chart-row-heading">
                      <strong>{initiative.title}</strong>
                      <span>
                        Net {money(profit)}
                      </span>
                    </div>
                    <div className="business-chart-measure">
                      <span>Revenue</span>
                      <div className="business-chart-track">
                        <div
                          className="business-chart-bar business-revenue-bar"
                          style={{ width: `${revenueWidth}%` }}
                        />
                      </div>
                      <strong>{money(revenue)}</strong>
                    </div>
                    <div className="business-chart-measure">
                      <span>Costs</span>
                      <div className="business-chart-track">
                        <div
                          className="business-chart-bar business-costs-bar"
                          style={{ width: `${costsWidth}%` }}
                        />
                      </div>
                      <strong>{money(costs)}</strong>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>

      <section
        className="business-register mt-6"
        aria-labelledby="business-register-heading"
        data-expandable-graph
      >
        <header className="business-register-heading">
          <div>
            <h3 id="business-register-heading">Business register</h3>
            <p className="section-copy">
              Update financial totals as each business grows.
            </p>
          </div>
          <div className="business-register-actions">
            <span className="business-register-count">
              {initiatives.length}{" "}
              {initiatives.length === 1 ? "business" : "businesses"}
            </span>
            <DataExportMenu
              title="Business register"
              sections={businessExportSections}
            />
            <GraphExpandButton viewName="business register" />
          </div>
        </header>
        {initiatives.length === 0 ? (
          <p className="empty mt-4">No business initiatives registered.</p>
        ) : (
          <div className="business-register-table-wrap mt-4 overflow-x-auto rounded-xl border border-[var(--line)]">
            <table className="w-full min-w-[1120px] border-collapse text-left text-sm">
              <caption className="sr-only">Registered businesses</caption>
              <thead className="bg-[color-mix(in_srgb,var(--primary)_6%,var(--surface))] text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Business
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Location
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Started
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Capital
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Revenue
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Costs
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Net profit
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {initiatives.map((initiative) => {
                  const capital = Number(initiative.capitalInvested);
                  const revenue = Number(initiative.revenueToDate);
                  const costs = Number(initiative.operatingCosts);
                  const profit = revenue - costs;

                  return (
                    <tr key={initiative.id}>
                      <th scope="row" className="px-4 py-3 font-semibold">
                        <span className="block">{initiative.title}</span>
                        <span className="mt-1 block text-xs font-normal text-[var(--muted)]">
                          {businessSectorLabels[initiative.sector]}
                        </span>
                      </th>
                      <td className="px-4 py-3 text-[var(--muted)]">
                        {initiative.location || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`business-status is-${initiative.status}`}
                        >
                          {businessStatusLabels[initiative.status]}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[var(--muted)]">
                        {formatDate(initiative.startDate)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium">
                        {money(capital)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium">
                        {money(revenue)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium">
                        {money(costs)}
                      </td>
                      <td
                        className={`whitespace-nowrap px-4 py-3 font-semibold ${
                          profit < 0
                            ? "text-[var(--bad)]"
                            : "text-[var(--good)]"
                        }`}
                      >
                        {money(profit)}
                      </td>
                      <td className="px-4 py-3 align-middle">
                        <div className="business-row-actions flex flex-wrap items-center gap-2">
                          <EditButton title={`Edit ${initiative.title}`} eyebrow="" dialogClassName="business-dialog" buttonIcon={<BusinessEditIcon />}>
                            <ActionForm
                              action={updateBusinessInitiative.bind(
                                null,
                                initiative.id,
                              )}
                              submit="Save changes"
                              className="business-form"
                            >
                              <label className="grid gap-1.5 text-sm font-medium">
                                <span>Business name <span className="required-field-marker" aria-hidden="true">*</span></span>
                                <input
                                  name="title"
                                  defaultValue={initiative.title}
                                  placeholder="Enter business name"
                                  minLength={2}
                                  maxLength={120}
                                  required
                                />
                              </label>
                              <label className="grid gap-1.5 text-sm font-medium">
                                <span>Sector <span className="required-field-marker" aria-hidden="true">*</span></span>
                                <select
                                  name="sector"
                                  defaultValue={initiative.sector}
                                  required
                                >
                                  {businessSectorOptions.map(
                                    ({ value, label }) => (
                                      <option key={value} value={value}>
                                        {label}
                                      </option>
                                    ),
                                  )}
                                </select>
                              </label>
                              <label className="grid gap-1.5 text-sm font-medium">
                                <span>Location</span>
                                <input
                                  name="location"
                                  defaultValue={initiative.location ?? ""}
                                  placeholder="Enter location"
                                  maxLength={160}
                                />
                              </label>
                              <label className="grid gap-1.5 text-sm font-medium">
                                <span>Status <span className="required-field-marker" aria-hidden="true">*</span></span>
                                <select
                                  name="status"
                                  defaultValue={initiative.status}
                                  required
                                >
                                  {businessStatusOptions.map(
                                    ({ value, label }) => (
                                      <option key={value} value={value}>
                                        {label}
                                      </option>
                                    ),
                                  )}
                                </select>
                              </label>
                              <label className="grid gap-1.5 text-sm font-medium">
                                <span>Capital invested <span className="required-field-marker" aria-hidden="true">*</span></span>
                                <CurrencyInput
                                  name="capitalInvested"
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  defaultValue={capital}
                                  placeholder="Enter amount"
                                  required
                                />
                              </label>
                              <label className="grid gap-1.5 text-sm font-medium">
                                <span>Revenue to date <span className="required-field-marker" aria-hidden="true">*</span></span>
                                <CurrencyInput
                                  name="revenueToDate"
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  defaultValue={revenue}
                                  placeholder="Enter amount"
                                  required
                                />
                              </label>
                              <label className="grid gap-1.5 text-sm font-medium">
                                <span>Operating costs <span className="required-field-marker" aria-hidden="true">*</span></span>
                                <CurrencyInput
                                  name="operatingCosts"
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  defaultValue={costs}
                                  placeholder="Enter amount"
                                  required
                                />
                              </label>
                              <label className="grid gap-1.5 text-sm font-medium">
                                <span>Start date <span className="required-field-marker" aria-hidden="true">*</span></span>
                                <input
                                  name="startDate"
                                  type="date"
                                  defaultValue={initiative.startDate.slice(
                                    0,
                                    10,
                                  )}
                                  required
                                />
                              </label>
                              <label className="business-form-full grid gap-1.5 text-sm font-medium">
                                <span>Notes</span>
                                <textarea
                                  name="description"
                                  rows={2}
                                  maxLength={500}
                                  defaultValue={initiative.description ?? ""}
                                  placeholder="Enter notes"
                                />
                              </label>
                              <CurrentPasswordField />
                            </ActionForm>
                          </EditButton>
                          {isAdmin && (
                            <DeleteButton
                              action={deleteBusinessInitiative.bind(
                                null,
                                initiative.id,
                              )}
                              what={`business "${initiative.title}"`}
                              buttonIcon={<BusinessDeleteIcon />}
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
                    Business totals
                  </th>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold">
                    {money(totals.capital)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold">
                    {money(totals.revenue)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold">
                    {money(totals.costs)}
                  </td>
                  <td
                    className={`whitespace-nowrap px-4 py-3 font-semibold ${
                      netProfit < 0
                        ? "text-[var(--bad)]"
                        : "text-[var(--good)]"
                    }`}
                  >
                    {money(netProfit)}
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
