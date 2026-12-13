import type { ReactNode } from "react";
import { ActionForm } from "@/components/common/ActionForm";
import { DeleteButton, EditButton } from "@/components/common/Buttons";
import { GraphExpandButton } from "@/components/common/GraphExpandButton";
import { money } from "@/lib/api";
import type {
  InvestmentAssetRecord,
  InvestmentManagementType,
  InvestmentManagementUser,
  InvestmentProjectRecord,
  InvestmentReportRecord,
  InvestmentRiskRecord,
  InvestmentReturnRecord,
  InvestmentTransactionRecord,
  InvestorProfile,
  ManagedInvestment,
  ProjectExpenseRecord,
  ProjectRevenueRecord,
} from "@app/types";
import {
  createInvestmentAsset,
  createInvestmentProject,
  createInvestmentReport,
  createInvestmentReturnForAllocation,
  createInvestmentRisk,
  createInvestmentTransactionForAllocation,
  createInvestorProfile,
  createManagedInvestment,
  createProjectExpense,
  createProjectRevenue,
  deleteInvestmentAsset,
  deleteInvestmentProject,
  deleteInvestmentReport,
  deleteInvestmentReturn,
  deleteInvestmentRisk,
  deleteInvestmentTransaction,
  deleteInvestorProfile,
  deleteManagedInvestment,
  deleteProjectExpense,
  deleteProjectRevenue,
  updateInvestmentAsset,
  updateInvestmentProject,
  updateInvestmentRisk,
  updateInvestorProfile,
  updateManagedInvestment,
  updateProjectExpense,
  updateProjectRevenue,
} from "@/app/dashboard/actions";

const fieldClass =
  "min-h-10 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]";
const labelClass = "grid gap-1.5 text-sm font-medium";
const selectClass = `${fieldClass} w-full`;
const projectStatuses = ["planned", "active", "paused", "completed", "cancelled"];
const investmentStatuses = ["active", "paused", "exited"];
const assetStatuses = ["active", "disposed", "written_off"];
const riskStatuses = ["open", "mitigating", "accepted", "closed"];
const returnTypes = ["dividend", "interest", "capital_gain", "other"];
const reportCountFields = new Set([
  "investmentCount",
  "projectCount",
  "investorCount",
  "openRisks",
]);

function projectName(projects: InvestmentProjectRecord[], id: number) {
  return projects.find((project) => project.id === id)?.name ?? "Project";
}

function InvestorOptions({ investors }: { investors: InvestorProfile[] }) {
  return investors.map((investor) => (
    <option key={investor.id} value={investor.id}>
      {investor.user?.name ?? `Investor #${investor.id}`}
    </option>
  ));
}

function ProjectOptions({ projects }: { projects: InvestmentProjectRecord[] }) {
  return projects.map((project) => (
    <option key={project.id} value={project.id}>
      {project.name}
    </option>
  ));
}

function PlusIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 20h4l11-11a2.1 2.1 0 0 0-3-3L5 17v3Z" />
      <path d="M14.5 7.5l3 3" />
      <path d="M4 20l4-1" />
    </svg>
  );
}

function DeleteIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 7h16" />
      <path d="M9 7V4h6v3" />
      <path d="M6.5 7l1 13h9l1-13" />
      <path d="M10 11v5M14 11v5" />
    </svg>
  );
}

function RequiredFieldName({ children }: { children: ReactNode }) {
  return (
    <span className="investment-field-label">
      {children}
      <span className="required-field-marker" aria-hidden="true">*</span>
    </span>
  );
}

function DeleteAction({
  isAdmin,
  action,
  what,
}: {
  isAdmin: boolean;
  action: (state: import("@app/types").FormState, data: FormData) => Promise<import("@app/types").FormState>;
  what: string;
}) {
  return isAdmin ? <DeleteButton action={action} what={what} buttonIcon={<DeleteIcon />} /> : null;
}

function MaximizableCard({
  children,
  className,
  viewName,
  expandable = true,
}: {
  children: ReactNode;
  className: string;
  viewName: string;
  expandable?: boolean;
}) {
  return (
    <article
      className={`${expandable ? "investment-management-maximizable-card " : ""}${className}`}
      data-expandable-graph={expandable || undefined}
    >
      {expandable && <GraphExpandButton viewName={viewName} />}
      {children}
    </article>
  );
}

export function InvestmentManagementSection({
  today,
  canManage,
  isAdmin,
  users,
  types,
  investors,
  projects,
  investments,
  transactions,
  expenses,
  revenues,
  assets,
  returns,
  risks,
  reports,
}: {
  today: string;
  canManage: boolean;
  isAdmin: boolean;
  users: InvestmentManagementUser[];
  types: InvestmentManagementType[];
  investors: InvestorProfile[];
  projects: InvestmentProjectRecord[];
  investments: ManagedInvestment[];
  transactions: InvestmentTransactionRecord[];
  expenses: ProjectExpenseRecord[];
  revenues: ProjectRevenueRecord[];
  assets: InvestmentAssetRecord[];
  returns: InvestmentReturnRecord[];
  risks: InvestmentRiskRecord[];
  reports: InvestmentReportRecord[];
}) {
  const totalPrincipal = investments.reduce(
    (total, investment) => total + Number(investment.principalBalance),
    0,
  );
  const totalValue = investments.reduce(
    (total, investment) => total + Number(investment.currentValue),
    0,
  );
  const totalReturns = returns.reduce(
    (total, investmentReturn) => total + Number(investmentReturn.amount),
    0,
  );
  const totalExpenses = expenses.reduce(
    (total, expense) => total + Number(expense.amount),
    0,
  );
  const totalRevenues = revenues.reduce(
    (total, revenue) => total + Number(revenue.amount),
    0,
  );
  const assignedUserIds = new Set(
    investors.map((investor) => investor.userId).filter((id) => id !== null),
  );
  const availableUsers = users.filter((user) => !assignedUserIds.has(user.id));

  return (
    <section
      className="investment-management-section mt-6 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-sm sm:p-7"
      aria-labelledby="investment-management-heading"
      data-expandable-graph
    >
      <header className="investment-management-header mb-5">
        <GraphExpandButton viewName="investment management" />
        <p className="eyebrow">INVESTMENT MANAGEMENT</p>
        <h2 id="investment-management-heading">Projects and allocations</h2>
        <p className="mt-1 max-w-3xl text-sm text-[var(--muted)]">
          Manage investor profiles, shared projects, capital movements,
          operating activity, assets, returns, risks, and saved reports.
        </p>
      </header>

      <div className="investment-management-metrics grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          ["Invested principal", money(totalPrincipal)],
          ["Current investment value", money(totalValue)],
          ["Recorded returns", money(totalReturns)],
          ["Project revenue", money(totalRevenues)],
          ["Project expenses", money(totalExpenses)],
        ].map(([label, value]) => (
          <article key={label} className="rounded-xl border border-[var(--line)] p-4">
            <span className="text-sm text-[var(--muted)]">{label}</span>
            <strong className="mt-1 block text-lg">{value}</strong>
          </article>
        ))}
      </div>

      <div className="investment-management-counts grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <p className="rounded-lg bg-[var(--surface-muted)] p-3 text-sm">
          {investors.length} investor profiles
        </p>
        <p className="rounded-lg bg-[var(--surface-muted)] p-3 text-sm">
          {projects.length} projects
        </p>
        <p className="rounded-lg bg-[var(--surface-muted)] p-3 text-sm">
          {investments.length} investor allocations
        </p>
        <p className="rounded-lg bg-[var(--surface-muted)] p-3 text-sm">
          {risks.filter((risk) => risk.status !== "closed").length} open risks
        </p>
      </div>

      <div className="investment-management-sections">
        <details className="rounded-xl border border-[var(--line)] p-4" data-expandable-graph open>
          <summary className="investment-management-expandable-summary investment-management-summary-with-actions cursor-pointer font-semibold">
            <span>Investors ({investors.length})</span>
            <span className="investment-management-summary-actions">
              {canManage && availableUsers.length > 0 && (
                <EditButton
                  title="Add investor profile"
                  eyebrow=""
                  buttonLabel=""
                  buttonClassName="btn plus-icon-button investment-management-add-button"
                  buttonAriaLabel="Add investor profile"
                  buttonIcon={<PlusIcon />}
                >
                  <ActionForm
                    action={createInvestorProfile}
                    submit="Add investor"
                    className="grid gap-3 investment-investor-create-form"
                  >
                    <label className={labelClass}>
                      <RequiredFieldName>User account</RequiredFieldName>
                      <select className={selectClass} name="userId" required defaultValue="">
                        <option value="" disabled>Select account</option>
                        {availableUsers.map((user) => (
                          <option key={user.id} value={user.id}>
                            {user.name} ({user.email})
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className={`${labelClass} investment-form-full`}>
                      Notes
                      <textarea className={`${fieldClass} min-h-20 py-2`} name="notes" rows={3} maxLength={500} />
                    </label>
                  </ActionForm>
                </EditButton>
              )}
              <GraphExpandButton viewName="investor profiles" />
            </span>
          </summary>
          {canManage && !availableUsers.length && (
            <p className="mt-4 text-sm text-[var(--muted)]">
              {users.length
                ? "Every active user already has an investor profile."
                : "No active user accounts are available to link."}
            </p>
          )}
          <div className="investment-management-card-list mt-4 grid gap-3 md:grid-cols-2">
            {investors.map((investor) => (
              <article key={investor.id} className="rounded-lg border border-[var(--line)] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-medium">{investor.user?.name ?? `Investor #${investor.id}`}</h3>
                    <p className="text-sm text-[var(--muted)]">
                      {investor.user?.email ?? "Account no longer linked"}
                    </p>
                    {investor.notes && <p className="mt-2 text-sm">{investor.notes}</p>}
                  </div>
                  <div className="flex gap-3">
                    {canManage && (
                      <EditButton title="Edit investor profile" eyebrow="" buttonIcon={<EditIcon />}>
                        <ActionForm
                          action={updateInvestorProfile.bind(null, investor.id)}
                          submit="Save changes"
                          className="stack investment-investor-edit-form"
                        >
                          <label className={labelClass}>
                            Notes
                            <input className={fieldClass} name="notes" defaultValue={investor.notes ?? ""} maxLength={500} />
                          </label>
                        </ActionForm>
                      </EditButton>
                    )}
                    <DeleteAction isAdmin={isAdmin} action={deleteInvestorProfile.bind(null, investor.id)} what="investor profile" />
                  </div>
                </div>
              </article>
            ))}
            {!investors.length && <p className="empty">No investor profiles yet.</p>}
          </div>
        </details>

        <details className="rounded-xl border border-[var(--line)] p-4" data-expandable-graph open>
          <summary className="investment-management-expandable-summary investment-management-summary-with-actions cursor-pointer font-semibold">
            <span>Projects ({projects.length})</span>
            <span className="investment-management-summary-actions">
              {canManage && (
                <EditButton
                  title="Create project"
                  eyebrow=""
                  buttonLabel=""
                  buttonClassName="btn plus-icon-button investment-management-add-button"
                  buttonAriaLabel="Create project"
                  buttonIcon={<PlusIcon />}
                >
                  <ActionForm
                    action={createInvestmentProject}
                    submit="Create project"
                    className="grid gap-3 investment-project-create-form"
                  >
                    <label className={labelClass}>
                      <RequiredFieldName>Project name</RequiredFieldName>
                      <input className={fieldClass} name="name" required minLength={2} maxLength={120} />
                    </label>
                    <label className={labelClass}>
                      <RequiredFieldName>Investment type</RequiredFieldName>
                      <select className={selectClass} name="investmentTypeId" required defaultValue="">
                        <option value="" disabled>Select type</option>
                        {types.map((type) => (
                          <option key={type.id} value={type.id}>{type.name}</option>
                        ))}
                      </select>
                    </label>
                    <label className={labelClass}>
                      Location
                      <input className={fieldClass} name="location" maxLength={160} />
                    </label>
                    <label className={labelClass}>
                      <RequiredFieldName>Start date</RequiredFieldName>
                      <input className={fieldClass} type="date" name="startDate" defaultValue={today} required />
                    </label>
                    <label className={labelClass}>
                      Target date
                      <input className={fieldClass} type="date" name="targetDate" />
                    </label>
                    <label className={labelClass}>
                      Status
                      <select className={selectClass} name="status" defaultValue="planned">
                        {projectStatuses.map((status) => (
                          <option key={status} value={status}>{status.replace("_", " ")}</option>
                        ))}
                      </select>
                    </label>
                    <label className={`${labelClass} investment-project-description`}>
                      Description
                      <textarea className={`${fieldClass} min-h-20 py-2`} name="description" maxLength={1000} />
                    </label>
                  </ActionForm>
                </EditButton>
              )}
              <GraphExpandButton viewName="investment projects" />
            </span>
          </summary>
          <div className="investment-management-card-list mt-4 grid gap-3 md:grid-cols-2">
            {projects.map((project) => (
              <article key={project.id} className="rounded-lg border border-[var(--line)] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-medium">{project.name}</h3>
                    <p className="text-sm text-[var(--muted)]">{project.investmentType?.name} · {project.status}</p>
                    <p className="text-sm text-[var(--muted)]">{project.location || "No location"} · Started {project.startDate}</p>
                    {project.description && <p className="mt-2 text-sm">{project.description}</p>}
                  </div>
                  <div className="flex gap-3">
                    {canManage && (
                      <EditButton title={`Edit ${project.name}`} eyebrow="" buttonIcon={<EditIcon />}>
                        <ActionForm
                          action={updateInvestmentProject.bind(null, project.id)}
                          submit="Save project"
                          className="grid gap-3 investment-project-edit-form"
                        >
                          <label className={labelClass}><RequiredFieldName>Name</RequiredFieldName><input className={fieldClass} name="name" defaultValue={project.name} required /></label>
                          <label className={labelClass}><RequiredFieldName>Type</RequiredFieldName><select className={selectClass} name="investmentTypeId" defaultValue={project.investmentTypeId} required>{types.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}</select></label>
                          <label className={labelClass}>Location<input className={fieldClass} name="location" defaultValue={project.location ?? ""} /></label>
                          <label className={labelClass}>Status<select className={selectClass} name="status" defaultValue={project.status}>{projectStatuses.map((status) => <option key={status} value={status}>{status}</option>)}</select></label>
                          <label className={labelClass}><RequiredFieldName>Start date</RequiredFieldName><input className={fieldClass} type="date" name="startDate" defaultValue={project.startDate} required /></label>
                          <label className={labelClass}>Target date<input className={fieldClass} type="date" name="targetDate" defaultValue={project.targetDate ?? ""} /></label>
                          <label className={`${labelClass} investment-project-description`}>Description<textarea className={`${fieldClass} min-h-20 py-2`} name="description" defaultValue={project.description ?? ""} /></label>
                        </ActionForm>
                      </EditButton>
                    )}
                    <DeleteAction isAdmin={isAdmin} action={deleteInvestmentProject.bind(null, project.id)} what={`project "${project.name}"`} />
                  </div>
                </div>
              </article>
            ))}
            {!projects.length && <p className="empty">Create a project to start organizing investments.</p>}
          </div>
        </details>

        <details className="rounded-xl border border-[var(--line)] p-4" data-expandable-graph open>
          <summary className="investment-management-expandable-summary investment-management-summary-with-actions investment-management-summary-with-movements cursor-pointer font-semibold">
            <span>Investments and capital movements ({investments.length})</span>
            <span className="investment-management-summary-actions">
              {canManage && projects.length > 0 && investors.length > 0 && (
                <EditButton
                  title="Add investor allocation"
                  eyebrow=""
                  buttonLabel="Allocation"
                  buttonAriaLabel="Add investor allocation"
                  buttonIcon={<PlusIcon />}
                  dialogClassName="investment-dialog"
                >
                  <ActionForm
                    action={createManagedInvestment}
                    submit="Create allocation"
                    className="grid gap-3 investment-allocation-create-form"
                  >
                    <label className={labelClass}>
                      <RequiredFieldName>Project</RequiredFieldName>
                      <select className={selectClass} name="projectId" required defaultValue="">
                        <option value="" disabled>Select project</option>
                        <ProjectOptions projects={projects} />
                      </select>
                    </label>
                    <label className={labelClass}>
                      <RequiredFieldName>Investor</RequiredFieldName>
                      <select className={selectClass} name="investorId" required defaultValue="">
                        <option value="" disabled>Select investor</option>
                        <InvestorOptions investors={investors} />
                      </select>
                    </label>
                    <label className={labelClass}>
                      <RequiredFieldName>Initial contribution</RequiredFieldName>
                      <input className={fieldClass} type="number" name="initialContribution" min="0.01" step="0.01" required />
                    </label>
                    <label className={labelClass}>
                      Current value
                      <input className={fieldClass} type="number" name="currentValue" min="0" step="0.01" />
                    </label>
                    <label className={labelClass}>
                      <RequiredFieldName>Currency</RequiredFieldName>
                      <input className={fieldClass} name="currency" defaultValue="ETB" maxLength={3} required />
                    </label>
                    <label className={labelClass}>
                      <RequiredFieldName>Start date</RequiredFieldName>
                      <input className={fieldClass} type="date" name="startDate" defaultValue={today} required />
                    </label>
                    <label className={labelClass}>
                      Status
                      <select className={selectClass} name="status" defaultValue="active">
                        {investmentStatuses.map((status) => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                    </label>
                    <label className={`${labelClass} investment-form-full`}>
                      Notes
                      <textarea className={`${fieldClass} min-h-20 py-2`} name="notes" rows={3} maxLength={1000} />
                    </label>
                  </ActionForm>
                </EditButton>
              )}
              {canManage && investments.length > 0 && (
                <>
                  <EditButton
                    title="Record investment transaction"
                    eyebrow=""
                    buttonLabel="Transaction"
                    buttonAriaLabel="Record transaction"
                    buttonIcon={<PlusIcon />}
                  >
                    <ActionForm
                      action={createInvestmentTransactionForAllocation}
                      submit="Record transaction"
                      className="grid gap-3 investment-movement-create-form"
                    >
                      <label className={labelClass}>
                        <RequiredFieldName>Investment allocation</RequiredFieldName>
                        <select className={selectClass} name="investmentId" required defaultValue="">
                          <option value="" disabled>Select allocation</option>
                          {investments.map((investment) => (
                            <option key={investment.id} value={investment.id}>
                              {investment.project?.name ?? "Project"} · {investment.investor?.user?.name ?? "Investor"} #{investment.id}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className={labelClass}>
                        Movement
                        <select className={selectClass} name="type" defaultValue="contribution">
                          <option value="contribution">Contribution</option>
                          <option value="withdrawal">Withdrawal</option>
                        </select>
                      </label>
                      <label className={labelClass}>
                        <RequiredFieldName>Amount</RequiredFieldName>
                        <input className={fieldClass} type="number" name="amount" min="0.01" step="0.01" required />
                      </label>
                      <label className={labelClass}>
                        <RequiredFieldName>Date</RequiredFieldName>
                        <input className={fieldClass} type="date" name="date" defaultValue={today} required />
                      </label>
                      <label className={`${labelClass} investment-form-full`}>
                        Note
                        <textarea className={`${fieldClass} min-h-20 py-2`} name="note" rows={3} maxLength={500} />
                      </label>
                    </ActionForm>
                  </EditButton>
                  <EditButton
                    title="Record investment return"
                    eyebrow=""
                    buttonLabel="Return"
                    buttonAriaLabel="Record return"
                    buttonIcon={<PlusIcon />}
                  >
                    <ActionForm
                      action={createInvestmentReturnForAllocation}
                      submit="Record return"
                      className="grid gap-3 investment-movement-create-form"
                    >
                      <label className={labelClass}>
                        <RequiredFieldName>Investment allocation</RequiredFieldName>
                        <select className={selectClass} name="investmentId" required defaultValue="">
                          <option value="" disabled>Select allocation</option>
                          {investments.map((investment) => (
                            <option key={investment.id} value={investment.id}>
                              {investment.project?.name ?? "Project"} · {investment.investor?.user?.name ?? "Investor"} #{investment.id}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className={labelClass}>
                        Return type
                        <select className={selectClass} name="type" defaultValue="dividend">
                          {returnTypes.map((type) => (
                            <option key={type} value={type}>{type.replace("_", " ")}</option>
                          ))}
                        </select>
                      </label>
                      <label className={labelClass}>
                        <RequiredFieldName>Amount</RequiredFieldName>
                        <input className={fieldClass} type="number" name="amount" min="0.01" step="0.01" required />
                      </label>
                      <label className={labelClass}>
                        <RequiredFieldName>Date</RequiredFieldName>
                        <input className={fieldClass} type="date" name="date" defaultValue={today} required />
                      </label>
                      <label className={`${labelClass} investment-form-full`}>
                        Notes
                        <textarea className={`${fieldClass} min-h-20 py-2`} name="notes" rows={3} maxLength={500} />
                      </label>
                    </ActionForm>
                  </EditButton>
                </>
              )}
              <GraphExpandButton viewName="investment allocations and movements" />
            </span>
          </summary>
          {canManage && (!projects.length || !investors.length) && (
            <p className="mt-4 text-sm text-[var(--muted)]">
              Create at least one project and investor profile before recording allocations.
            </p>
          )}
          <div className="mt-4 grid gap-3">
            {investments.map((investment) => {
              const investmentTransactions = transactions.filter((item) => item.investmentId === investment.id);
              const investmentReturns = returns.filter((item) => item.investmentId === investment.id);
              return (
                <MaximizableCard
                  key={investment.id}
                  className="rounded-lg border border-[var(--line)] p-4"
                  viewName={`${investment.project?.name ?? "Project"} investment allocation`}
                  expandable={false}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-medium">{investment.project?.name ?? "Project"} · {investment.investor?.user?.name ?? "Investor"}</h3>
                      <p className="text-sm text-[var(--muted)]">Principal {money(Number(investment.principalBalance))} · Current value {money(Number(investment.currentValue))} · {investment.currency} · {investment.status}</p>
                      <p className="text-sm text-[var(--muted)]">Started {investment.startDate}{investment.notes ? ` · ${investment.notes}` : ""}</p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {canManage && (
                        <EditButton title="Update allocation" eyebrow="" dialogClassName="investment-dialog" buttonIcon={<EditIcon />}>
                          <ActionForm action={updateManagedInvestment.bind(null, investment.id)} submit="Save allocation" className="investment-form investment-edit-form">
                            <label className={labelClass}><RequiredFieldName>Current value</RequiredFieldName><input className={fieldClass} type="number" name="currentValue" min="0" step="0.01" defaultValue={investment.currentValue} required /></label>
                            <label className={labelClass}><RequiredFieldName>Start date</RequiredFieldName><input className={fieldClass} type="date" name="startDate" defaultValue={investment.startDate} required /></label>
                            <label className={labelClass}>Status<select className={selectClass} name="status" defaultValue={investment.status}>{investmentStatuses.map((status) => <option key={status} value={status}>{status}</option>)}</select></label>
                            <label className={`${labelClass} investment-form-full`}>
                              Notes
                              <textarea className={`${fieldClass} py-2`} name="notes" rows={4} maxLength={1000} defaultValue={investment.notes ?? ""} />
                            </label>
                          </ActionForm>
                        </EditButton>
                      )}
                      <DeleteAction isAdmin={isAdmin} action={deleteManagedInvestment.bind(null, investment.id)} what="investment allocation" />
                    </div>
                  </div>
                  {(investmentTransactions.length > 0 || investmentReturns.length > 0) && (
                    <div className="mt-4 grid gap-4 border-t border-[var(--line)] pt-4 md:grid-cols-2">
                      <div>
                        <h4 className="font-medium">Transactions</h4>
                        <ul className="mt-2 grid gap-2">
                          {investmentTransactions.map((transaction) => (
                            <li key={transaction.id} className="flex flex-wrap justify-between gap-2 text-sm">
                              <span>{transaction.date} · {transaction.type} · {money(Number(transaction.amount))}{transaction.note ? ` · ${transaction.note}` : ""}</span>
                              <DeleteAction isAdmin={isAdmin} action={deleteInvestmentTransaction.bind(null, transaction.id)} what="transaction" />
                            </li>
                          ))}
                          {!investmentTransactions.length && <li className="text-sm text-[var(--muted)]">No transactions recorded.</li>}
                        </ul>
                      </div>
                      <div className="border-t border-[var(--line)] pt-4 md:border-l md:border-t-0 md:pt-0 md:pl-4">
                        <h4 className="font-medium">Returns</h4>
                        <ul className="mt-2 grid gap-2">
                          {investmentReturns.map((item) => (
                            <li key={item.id} className="flex flex-wrap justify-between gap-2 text-sm">
                              <span>{item.date} · {item.type.replace("_", " ")} · {money(Number(item.amount))}{item.notes ? ` · ${item.notes}` : ""}</span>
                              <DeleteAction isAdmin={isAdmin} action={deleteInvestmentReturn.bind(null, item.id)} what="investment return" />
                            </li>
                          ))}
                          {!investmentReturns.length && <li className="text-sm text-[var(--muted)]">No returns recorded.</li>}
                        </ul>
                      </div>
                    </div>
                  )}
                </MaximizableCard>
              );
            })}
            {!investments.length && <p className="empty">No allocations have been recorded.</p>}
          </div>
        </details>

        <details className="rounded-xl border border-[var(--line)] p-4" data-expandable-graph>
          <summary className="investment-management-expandable-summary cursor-pointer font-semibold">
            Project expenses and revenues ({expenses.length + revenues.length})
            <GraphExpandButton viewName="project expenses and revenues" />
          </summary>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-medium">Expenses</h3>
                {canManage && projects.length > 0 && (
                  <EditButton
                    title="Add project expense"
                    eyebrow=""
                    buttonLabel="Add expense"
                    buttonAriaLabel="Add project expense"
                    buttonIcon={<PlusIcon />}
                    dialogClassName="investment-dialog"
                  >
                    <ActionForm action={createProjectExpense} submit="Add expense" className="investment-form">
                      <label className={labelClass}>
                        <RequiredFieldName>Project</RequiredFieldName>
                        <select className={selectClass} name="projectId" required defaultValue="">
                          <option value="" disabled>Select project</option>
                          <ProjectOptions projects={projects} />
                        </select>
                      </label>
                      <label className={labelClass}>
                        <RequiredFieldName>Title</RequiredFieldName>
                        <input className={fieldClass} name="title" required />
                      </label>
                      <label className={labelClass}>
                        <RequiredFieldName>Amount</RequiredFieldName>
                        <input className={fieldClass} type="number" name="amount" min="0.01" step="0.01" required />
                      </label>
                      <label className={labelClass}>
                        <RequiredFieldName>Date</RequiredFieldName>
                        <input className={fieldClass} type="date" name="date" defaultValue={today} required />
                      </label>
                      <label className={labelClass}>
                        Category
                        <input className={fieldClass} name="category" />
                      </label>
                      <label className={labelClass}>
                        Payee
                        <input className={fieldClass} name="payee" />
                      </label>
                      <label className={`${labelClass} investment-form-full`}>
                        Notes
                        <textarea className={`${fieldClass} min-h-20 py-2`} name="notes" rows={3} maxLength={500} />
                      </label>
                    </ActionForm>
                  </EditButton>
                )}
              </div>
              <ul className="mt-2 grid gap-2">
                {expenses.map((expense) => (
                  <li
                    key={expense.id}
                    className="investment-management-maximizable-card rounded-lg border border-[var(--line)] p-3"
                    data-expandable-graph
                  >
                    <GraphExpandButton viewName={`${expense.title} expense`} />
                    <div className="flex flex-wrap justify-between gap-3">
                      <span className="text-sm"><strong>{expense.title}</strong> · {projectName(projects, expense.projectId)} · {expense.date} · {money(Number(expense.amount))}</span>
                      <div className="flex gap-3">
                        {canManage && (
                          <EditButton title="Edit project expense" eyebrow="" dialogClassName="expense-edit-dialog" buttonIcon={<EditIcon />}>
                            <ActionForm action={updateProjectExpense.bind(null, expense.id)} submit="Save expense" className="grid expense-edit-form">
                              <div className="expense-edit-details">
                                <label className={labelClass}>
                                  <RequiredFieldName>Title</RequiredFieldName>
                                  <input className={fieldClass} name="title" defaultValue={expense.title} required />
                                </label>
                                <label className={labelClass}>
                                  <RequiredFieldName>Amount</RequiredFieldName>
                                  <input className={fieldClass} type="number" name="amount" min="0.01" step="0.01" defaultValue={expense.amount} required />
                                </label>
                                <label className={labelClass}>
                                  <RequiredFieldName>Date</RequiredFieldName>
                                  <input className={fieldClass} type="date" name="date" defaultValue={expense.date} required />
                                </label>
                              </div>
                              <div className="expense-edit-secondary">
                                <label className={labelClass}>
                                  Notes
                                  <textarea className={fieldClass} name="notes" rows={4} maxLength={500} defaultValue={expense.notes ?? ""} />
                                </label>
                                <div className="grid gap-3">
                                  <label className={labelClass}>
                                    Category
                                    <input className={fieldClass} name="category" defaultValue={expense.category ?? ""} />
                                  </label>
                                  <label className={labelClass}>
                                    Payee
                                    <input className={fieldClass} name="payee" defaultValue={expense.payee ?? ""} />
                                  </label>
                                </div>
                              </div>
                            </ActionForm>
                          </EditButton>
                        )}
                        <DeleteAction isAdmin={isAdmin} action={deleteProjectExpense.bind(null, expense.id)} what="project expense" />
                      </div>
                    </div>
                  </li>
                ))}
                {!expenses.length && <li className="text-sm text-[var(--muted)]">No project expenses.</li>}
              </ul>
            </div>
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-medium">Revenues</h3>
                {canManage && projects.length > 0 && (
                  <EditButton
                    title="Add project revenue"
                    eyebrow=""
                    buttonLabel="Add revenue"
                    buttonAriaLabel="Add project revenue"
                    buttonIcon={<PlusIcon />}
                    dialogClassName="investment-dialog"
                  >
                    <ActionForm action={createProjectRevenue} submit="Add revenue" className="investment-form">
                      <label className={labelClass}>
                        <RequiredFieldName>Project</RequiredFieldName>
                        <select className={selectClass} name="projectId" required defaultValue="">
                          <option value="" disabled>Select project</option>
                          <ProjectOptions projects={projects} />
                        </select>
                      </label>
                      <label className={labelClass}>
                        <RequiredFieldName>Title</RequiredFieldName>
                        <input className={fieldClass} name="title" required />
                      </label>
                      <label className={labelClass}>
                        <RequiredFieldName>Amount</RequiredFieldName>
                        <input className={fieldClass} type="number" name="amount" min="0.01" step="0.01" required />
                      </label>
                      <label className={labelClass}>
                        <RequiredFieldName>Date</RequiredFieldName>
                        <input className={fieldClass} type="date" name="date" defaultValue={today} required />
                      </label>
                      <label className={labelClass}>
                        Category
                        <input className={fieldClass} name="category" />
                      </label>
                      <label className={labelClass}>
                        Source
                        <input className={fieldClass} name="source" />
                      </label>
                      <label className={`${labelClass} investment-form-full`}>
                        Notes
                        <textarea className={`${fieldClass} py-2`} name="notes" rows={4} maxLength={500} />
                      </label>
                    </ActionForm>
                  </EditButton>
                )}
              </div>
              <ul className="mt-2 grid gap-2">
                {revenues.map((revenue) => (
                  <li
                    key={revenue.id}
                    className="investment-management-maximizable-card rounded-lg border border-[var(--line)] p-3"
                    data-expandable-graph
                  >
                    <GraphExpandButton viewName={`${revenue.title} revenue`} />
                    <div className="flex flex-wrap justify-between gap-3">
                      <span className="text-sm"><strong>{revenue.title}</strong> · {projectName(projects, revenue.projectId)} · {revenue.date} · {money(Number(revenue.amount))}</span>
                      <div className="flex gap-3">
                        {canManage && (
                          <EditButton title="Edit project revenue" eyebrow="" dialogClassName="investment-dialog" buttonIcon={<EditIcon />}>
                            <ActionForm action={updateProjectRevenue.bind(null, revenue.id)} submit="Save revenue" className="investment-form">
                              <label className={labelClass}>
                                <RequiredFieldName>Title</RequiredFieldName>
                                <input className={fieldClass} name="title" defaultValue={revenue.title} required />
                              </label>
                              <label className={labelClass}>
                                <RequiredFieldName>Amount</RequiredFieldName>
                                <input className={fieldClass} type="number" name="amount" min="0.01" step="0.01" defaultValue={revenue.amount} required />
                              </label>
                              <label className={labelClass}>
                                <RequiredFieldName>Date</RequiredFieldName>
                                <input className={fieldClass} type="date" name="date" defaultValue={revenue.date} required />
                              </label>
                              <label className={labelClass}>
                                Category
                                <input className={fieldClass} name="category" defaultValue={revenue.category ?? ""} />
                              </label>
                              <label className={labelClass}>
                                Source
                                <input className={fieldClass} name="source" defaultValue={revenue.source ?? ""} />
                              </label>
                              <label className={`${labelClass} investment-form-full`}>
                                Notes
                                <textarea className={`${fieldClass} py-2`} name="notes" rows={4} maxLength={500} defaultValue={revenue.notes ?? ""} />
                              </label>
                            </ActionForm>
                          </EditButton>
                        )}
                        <DeleteAction isAdmin={isAdmin} action={deleteProjectRevenue.bind(null, revenue.id)} what="project revenue" />
                      </div>
                    </div>
                  </li>
                ))}
                {!revenues.length && <li className="text-sm text-[var(--muted)]">No project revenues.</li>}
              </ul>
            </div>
          </div>
        </details>

        <details className="rounded-xl border border-[var(--line)] p-4" data-expandable-graph>
          <summary className="investment-management-expandable-summary investment-management-summary-with-actions investment-management-summary-with-movements cursor-pointer font-semibold">
            <span>Assets and risk assessments ({assets.length} assets · {risks.length} risks)</span>
            <span className="investment-management-summary-actions">
              {canManage && projects.length > 0 && (
                <>
                  <EditButton
                    title="Register investment asset"
                    eyebrow=""
                    buttonLabel="Asset"
                    buttonAriaLabel="Add investment asset"
                    buttonIcon={<PlusIcon />}
                    dialogClassName="investment-dialog"
                  >
                    <ActionForm action={createInvestmentAsset} submit="Add asset" className="investment-form">
                      <label className={labelClass}>
                        <RequiredFieldName>Project</RequiredFieldName>
                        <select className={selectClass} name="projectId" required defaultValue="">
                          <option value="" disabled>Select project</option>
                          <ProjectOptions projects={projects} />
                        </select>
                      </label>
                      <label className={labelClass}>
                        <RequiredFieldName>Asset name</RequiredFieldName>
                        <input className={fieldClass} name="name" required />
                      </label>
                      <label className={labelClass}>
                        <RequiredFieldName>Purchase date</RequiredFieldName>
                        <input className={fieldClass} type="date" name="purchaseDate" defaultValue={today} required />
                      </label>
                      <label className={labelClass}>
                        Category
                        <input className={fieldClass} name="category" />
                      </label>
                      <label className={labelClass}>
                        <RequiredFieldName>Purchase value</RequiredFieldName>
                        <input className={fieldClass} type="number" name="purchaseValue" min="0" step="0.01" required />
                      </label>
                      <label className={labelClass}>
                        <RequiredFieldName>Current value</RequiredFieldName>
                        <input className={fieldClass} type="number" name="currentValue" min="0" step="0.01" required />
                      </label>
                      <label className={labelClass}>
                        Status
                        <select className={selectClass} name="status" defaultValue="active">
                          {assetStatuses.map((status) => (
                            <option key={status} value={status}>{status.replace("_", " ")}</option>
                          ))}
                        </select>
                      </label>
                    </ActionForm>
                  </EditButton>
                  <EditButton
                    title="Assess project risk"
                    eyebrow=""
                    buttonLabel="Risk"
                    buttonAriaLabel="Add risk assessment"
                    buttonIcon={<PlusIcon />}
                    dialogClassName="investment-dialog"
                  >
                    <ActionForm action={createInvestmentRisk} submit="Add risk" className="investment-form">
                      <label className={labelClass}>
                        <RequiredFieldName>Project</RequiredFieldName>
                        <select className={selectClass} name="projectId" required defaultValue="">
                          <option value="" disabled>Select project</option>
                          <ProjectOptions projects={projects} />
                        </select>
                      </label>
                      <label className={labelClass}>
                        <RequiredFieldName>Risk title</RequiredFieldName>
                        <input className={fieldClass} name="title" required />
                      </label>
                      <label className={labelClass}>
                        <RequiredFieldName>Likelihood (1-5)</RequiredFieldName>
                        <input className={fieldClass} type="number" name="likelihood" min="1" max="5" defaultValue="3" required />
                      </label>
                      <label className={labelClass}>
                        <RequiredFieldName>Impact (1-5)</RequiredFieldName>
                        <input className={fieldClass} type="number" name="impact" min="1" max="5" defaultValue="3" required />
                      </label>
                      <label className={labelClass}>
                        Category
                        <input className={fieldClass} name="category" />
                      </label>
                      <label className={`${labelClass} investment-form-full`}>
                        Mitigation
                        <textarea className={`${fieldClass} min-h-16 py-2`} name="mitigation" maxLength={1000} />
                      </label>
                      <label className={labelClass}>
                        Status
                        <select className={selectClass} name="status" defaultValue="open">
                          {riskStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
                        </select>
                      </label>
                      <label className={labelClass}>
                        Review date
                        <input className={fieldClass} type="date" name="reviewDate" />
                      </label>
                    </ActionForm>
                  </EditButton>
                </>
              )}
              <GraphExpandButton viewName="investment assets and risks" />
            </span>
          </summary>
          <div className="investment-management-card-list mt-4 grid gap-3 md:grid-cols-2">
            {assets.map((asset) => (
              <MaximizableCard
                key={asset.id}
                className="rounded-lg border border-[var(--line)] p-4"
                viewName={`${asset.name} investment asset`}
              >
                <div className="flex justify-between gap-3">
                  <div><h3 className="font-medium">{asset.name}</h3><p className="text-sm text-[var(--muted)]">{projectName(projects, asset.projectId)} · {asset.status}</p><p className="text-sm">Current value {money(Number(asset.currentValue))} (purchased for {money(Number(asset.purchaseValue))})</p></div>
                  <div className="flex gap-3">
                    {canManage && (
                      <EditButton title={`Edit ${asset.name}`} buttonIcon={<EditIcon />}>
                        <ActionForm action={updateInvestmentAsset.bind(null, asset.id)} submit="Save asset">
                          <label className={labelClass}><RequiredFieldName>Name</RequiredFieldName><input className={fieldClass} name="name" defaultValue={asset.name} required /></label>
                          <label className={labelClass}>Category<input className={fieldClass} name="category" defaultValue={asset.category ?? ""} /></label>
                          <label className={labelClass}><RequiredFieldName>Purchase date</RequiredFieldName><input className={fieldClass} type="date" name="purchaseDate" defaultValue={asset.purchaseDate} required /></label>
                          <label className={labelClass}><RequiredFieldName>Purchase value</RequiredFieldName><input className={fieldClass} type="number" name="purchaseValue" defaultValue={asset.purchaseValue} min="0" step="0.01" required /></label>
                          <label className={labelClass}><RequiredFieldName>Current value</RequiredFieldName><input className={fieldClass} type="number" name="currentValue" defaultValue={asset.currentValue} min="0" step="0.01" required /></label>
                          <label className={labelClass}>Status<select className={selectClass} name="status" defaultValue={asset.status}>{assetStatuses.map((status) => <option key={status} value={status}>{status}</option>)}</select></label>
                          <label className={labelClass}>Notes<input className={fieldClass} name="notes" defaultValue={asset.notes ?? ""} /></label>
                        </ActionForm>
                      </EditButton>
                    )}
                    <DeleteAction isAdmin={isAdmin} action={deleteInvestmentAsset.bind(null, asset.id)} what="investment asset" />
                  </div>
                </div>
              </MaximizableCard>
            ))}
            {risks.map((risk) => (
              <MaximizableCard
                key={risk.id}
                className="rounded-lg border border-[var(--line)] p-4"
                viewName={`${risk.title} risk assessment`}
              >
                <div className="flex justify-between gap-3">
                  <div><h3 className="font-medium">{risk.title}</h3><p className="text-sm text-[var(--muted)]">{projectName(projects, risk.projectId)} · {risk.category ?? "Uncategorized"} · {risk.status}</p><p className="text-sm">Risk score {risk.likelihood} × {risk.impact}{risk.mitigation ? ` · Mitigation: ${risk.mitigation}` : ""}</p></div>
                  <div className="flex gap-3">
                    {canManage && (
                      <EditButton title={`Update ${risk.title}`} buttonIcon={<EditIcon />}>
                        <ActionForm action={updateInvestmentRisk.bind(null, risk.id)} submit="Save risk">
                          <label className={labelClass}><RequiredFieldName>Title</RequiredFieldName><input className={fieldClass} name="title" defaultValue={risk.title} required /></label>
                          <div className="grid grid-cols-2 gap-3">
                            <label className={labelClass}><RequiredFieldName>Likelihood</RequiredFieldName><input className={fieldClass} type="number" name="likelihood" min="1" max="5" defaultValue={risk.likelihood} required /></label>
                            <label className={labelClass}><RequiredFieldName>Impact</RequiredFieldName><input className={fieldClass} type="number" name="impact" min="1" max="5" defaultValue={risk.impact} required /></label>
                          </div>
                          <label className={labelClass}>Category<input className={fieldClass} name="category" defaultValue={risk.category ?? ""} /></label>
                          <label className={labelClass}>Status<select className={selectClass} name="status" defaultValue={risk.status}>{riskStatuses.map((status) => <option key={status} value={status}>{status}</option>)}</select></label>
                          <label className={labelClass}>Mitigation<textarea className={`${fieldClass} min-h-16 py-2`} name="mitigation" defaultValue={risk.mitigation ?? ""} /></label>
                          <label className={labelClass}>Review date<input className={fieldClass} type="date" name="reviewDate" defaultValue={risk.reviewDate ?? ""} /></label>
                        </ActionForm>
                      </EditButton>
                    )}
                    <DeleteAction isAdmin={isAdmin} action={deleteInvestmentRisk.bind(null, risk.id)} what="risk assessment" />
                  </div>
                </div>
              </MaximizableCard>
            ))}
            {!assets.length && !risks.length && <p className="empty">No assets or risks have been recorded.</p>}
          </div>
        </details>

        <details className="rounded-xl border border-[var(--line)] p-4" data-expandable-graph>
          <summary className="investment-management-expandable-summary investment-management-summary-with-actions investment-management-summary-with-movements cursor-pointer font-semibold">
            <span>Saved reports ({reports.length})</span>
            <span className="investment-management-summary-actions">
              {canManage && (
                <EditButton
                  title="Generate portfolio report"
                  eyebrow=""
                  buttonLabel="Report"
                  buttonAriaLabel="Generate portfolio report"
                  buttonIcon={<PlusIcon />}
                  dialogClassName="investment-dialog"
                >
                  <ActionForm action={createInvestmentReport} submit="Generate report" className="investment-form">
                    <label className={labelClass}>
                      <RequiredFieldName>Report title</RequiredFieldName>
                      <input className={fieldClass} name="title" required minLength={2} maxLength={120} />
                    </label>
                    <label className={labelClass}>
                      Period start
                      <input className={fieldClass} type="date" name="periodStart" />
                    </label>
                    <label className={labelClass}>
                      Period end
                      <input className={fieldClass} type="date" name="periodEnd" />
                    </label>
                  </ActionForm>
                </EditButton>
              )}
              <GraphExpandButton viewName="saved investment reports" />
            </span>
          </summary>
          <div className="investment-management-card-list mt-4 grid gap-3 md:grid-cols-2">
            {reports.map((report) => (
              <MaximizableCard
                key={report.id}
                className="rounded-lg border border-[var(--line)] p-4"
                viewName={`${report.title} report`}
              >
                <div className="flex justify-between gap-3">
                  <div>
                    <h3 className="font-medium">{report.title}</h3>
                    <p className="text-sm text-[var(--muted)]">{report.reportType} · {report.periodStart ?? "All time"} – {report.periodEnd ?? "Present"} · Saved {report.createdAt.slice(0, 10)}</p>
                    <p className="mt-2 text-sm">
                      {Object.entries(report.data).map(([key, value]) => `${key.replace(/([A-Z])/g, " $1")}: ${typeof value === "number" && !reportCountFields.has(key) ? money(value) : String(value)}`).join(" · ")}
                    </p>
                  </div>
                  <DeleteAction isAdmin={isAdmin} action={deleteInvestmentReport.bind(null, report.id)} what={`report "${report.title}"`} />
                </div>
              </MaximizableCard>
            ))}
            {!reports.length && <p className="empty">No saved reports yet.</p>}
          </div>
        </details>
      </div>
    </section>
  );
}
