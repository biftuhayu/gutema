"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ActionForm } from "@/components/common/ActionForm";
import { DeleteButton, EditButton } from "@/components/common/Buttons";
import {
  DataExportMenu,
  type ExportSection,
} from "@/components/common/DataExportMenu";
import { GraphExpandButton } from "@/components/common/GraphExpandButton";
import {
  type DnsAddressCategory,
  DNS_ADDRESS_STATUSES,
  DNS_ADDRESS_STATUS_LABELS,
  type DnsAddressRecord,
} from "@app/types";
import {
  createSocialAccount,
  createWebsiteAccount,
  createDnsAddress,
  deleteSocialAccount,
  deleteWebsiteAccount,
  deleteDnsAddress,
  reorderDnsAddressRecords,
  updateSocialAccount,
  updateWebsiteAccount,
  updateDnsAddress,
} from "@/app/dashboard/actions";
import { AccountManagementTabs } from "./AccountManagementTabs";
import { DnsAddressSecret } from "./DnsAddressSecret";

function DnsEditIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 20h4l11-11a2.1 2.1 0 0 0-3-3L5 17v3Z" />
      <path d="m14.5 7.5 3 3" />
    </svg>
  );
}

function DnsAddressFields({
  record,
  category,
}: {
  record?: DnsAddressRecord;
  category: DnsAddressCategory;
}) {
  return (
    <>
      {category === "dns" ? (
        <>
          <label className="dns-address-form-field">
            <span>
              Account name{" "}
              <span className="required-field-marker" aria-hidden="true">
                *
              </span>
            </span>
            <input
              name="name"
              defaultValue={record?.name ?? ""}
              placeholder="e.g. Personal Gmail"
              maxLength={120}
              required
            />
          </label>
          <label className="dns-address-form-field">
            <span>
              Email address{" "}
              <span className="required-field-marker" aria-hidden="true">
                *
              </span>
            </span>
            <input
              name="email"
              type="text"
              defaultValue={record?.email ?? ""}
              placeholder="e.g. Personal Gmail"
              maxLength={255}
              required
            />
          </label>
          <label className="dns-address-form-field dns-address-form-full">
            <span>Provider or service</span>
            <input
              name="provider"
              defaultValue={record?.provider ?? ""}
              placeholder="e.g. Google, GoDaddy"
              maxLength={120}
            />
          </label>
          <label className="dns-address-form-field dns-address-form-full">
            <span>
              Related links <small>Enter one URL per line</small>
            </span>
            <textarea
              name="links"
              rows={3}
              maxLength={5000}
              defaultValue={record?.links ?? ""}
              placeholder={"https://example.com\nhttps://admin.example.com"}
            />
          </label>
          <label className="dns-address-form-field dns-address-form-full">
            <span>Purpose / related ideas</span>
            <textarea
              name="purpose"
              rows={3}
              maxLength={7001}
              defaultValue={[record?.purpose, record?.dnsDetails]
                .filter(Boolean)
                .join("\n")}
              placeholder="What this account is used for, including domain or DNS details"
            />
          </label>
        </>
      ) : category === "social" ? (
        <>
          <label className="dns-address-form-field">
            <span>
              Account name{" "}
              <span className="required-field-marker" aria-hidden="true">
                *
              </span>
            </span>
            <input
              name="name"
              defaultValue={record?.name ?? ""}
              placeholder="e.g. Gutema LinkedIn"
              maxLength={120}
              required
            />
          </label>
          <label className="dns-address-form-field">
            <span>
              Platform{" "}
              <span className="required-field-marker" aria-hidden="true">
                *
              </span>
            </span>
            <input
              name="platform"
              defaultValue={record?.platform ?? ""}
              placeholder="e.g. LinkedIn, Instagram"
              maxLength={80}
              required
            />
          </label>
          <label className="dns-address-form-field">
            <span>Username / handle</span>
            <input
              name="username"
              defaultValue={record?.username ?? ""}
              placeholder="@username"
              maxLength={120}
            />
          </label>
          <label className="dns-address-form-field">
            <span>Login email</span>
            <input
              name="email"
              type="email"
              defaultValue={record?.email ?? ""}
              placeholder="name@example.com"
              maxLength={255}
            />
          </label>
          <label className="dns-address-form-field dns-address-form-full">
            <span>Profile URL</span>
            <input
              name="profileUrl"
              type="url"
              defaultValue={record?.profileUrl ?? ""}
              placeholder="https://social.example/username"
              maxLength={500}
            />
          </label>
        </>
      ) : (
        <>
          <label className="dns-address-form-field">
            <span>
              Website name{" "}
              <span className="required-field-marker" aria-hidden="true">
                *
              </span>
            </span>
            <input
              name="name"
              defaultValue={record?.name ?? ""}
              placeholder="e.g. Gutema website"
              maxLength={120}
              required
            />
          </label>
          <label className="dns-address-form-field">
            <span>
              Domain{" "}
              <span className="required-field-marker" aria-hidden="true">
                *
              </span>
            </span>
            <input
              name="domain"
              defaultValue={record?.domain ?? ""}
              placeholder="example.com"
              maxLength={253}
              required
            />
          </label>
          <label className="dns-address-form-field">
            <span>Registrar</span>
            <input
              name="registrar"
              defaultValue={record?.registrar ?? ""}
              placeholder="e.g. GoDaddy"
              maxLength={120}
            />
          </label>
          <label className="dns-address-form-field">
            <span>Hosting provider</span>
            <input
              name="hostingProvider"
              defaultValue={record?.hostingProvider ?? ""}
              placeholder="e.g. Vercel"
              maxLength={120}
            />
          </label>
          <label className="dns-address-form-field">
            <span>Contact email</span>
            <input
              name="email"
              type="email"
              defaultValue={record?.email ?? ""}
              placeholder="name@example.com"
              maxLength={255}
            />
          </label>
          <label className="dns-address-form-field">
            <span>Renewal date</span>
            <input name="expiryDate" type="date" defaultValue={record?.expiryDate ?? ""} />
          </label>
          <label className="dns-address-form-field dns-address-form-full">
            <span>Admin URL</span>
            <input
              name="adminUrl"
              type="url"
              defaultValue={record?.adminUrl ?? ""}
              placeholder="https://example.com/admin"
              maxLength={500}
            />
          </label>
        </>
      )}
      <label className="dns-address-form-field dns-address-form-full">
        <span>Account status</span>
        <select name="status" defaultValue={record?.status ?? ""} required>
          <option value="" disabled>
            Select a status
          </option>
          {DNS_ADDRESS_STATUSES.map((status) => (
            <option key={status} value={status}>
              {DNS_ADDRESS_STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </label>
      <label className="dns-address-form-field dns-address-form-full">
        <span>Notes</span>
        <textarea
          name="notes"
          rows={3}
          maxLength={2000}
          defaultValue={record?.notes ?? ""}
          placeholder="Other useful information"
        />
      </label>
      <label className="dns-address-form-field dns-address-form-full">
        <span>Password or recovery secret</span>
        <input
          name="secret"
          type="password"
          autoComplete="new-password"
          maxLength={2048}
          placeholder={
            record?.hasSecret
              ? "Leave blank to keep the saved secret"
              : "Optional; encrypted before storage"
          }
        />
      </label>
      {record?.hasSecret && (
        <label className="dns-address-clear-secret dns-address-form-full">
          <input type="checkbox" name="clearSecret" />
          Remove the saved password or recovery secret
        </label>
      )}
      {record && (
        <label className="dns-address-form-field dns-address-form-full">
          <span>
            Current password{" "}
            <small>Required only when saving or clearing a secret</small>
          </span>
          <input
            name="currentPassword"
            type="password"
            autoComplete="current-password"
          />
        </label>
      )}
    </>
  );
}

function safeLink(value: string) {
  const input = value.trim();
  const candidate = /^https?:\/\//i.test(input) ? input : `https://${input}`;
  const host = candidate.match(/^https?:\/\/([^/?#]*)/i)?.[1];
  if (!host || /\s/.test(host)) return null;
  try {
    const url = new URL(candidate);
    return url.protocol === "http:" || url.protocol === "https:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

function DnsAddressLinks({ value }: { value: string }) {
  const links = value
    .split(/\r?\n/)
    .map((link) => link.trim())
    .filter(Boolean);
  if (!links.length) return <span className="dns-address-table-empty">—</span>;
  return (
    <ul className="dns-address-table-links">
      {links.map((link, index) => {
        const href = safeLink(link);
        return (
          <li key={`${link}-${index}`}>
            {href ? (
              <a href={href} target="_blank" rel="noopener noreferrer" title={link}>
                {link}
              </a>
            ) : (
              link
            )}
          </li>
        );
      })}
    </ul>
  );
}

function DnsAddressCreateButton({
  category,
}: {
  category: DnsAddressCategory;
}) {
  const createAction =
    category === "dns"
      ? createDnsAddress
      : category === "social"
        ? createSocialAccount
        : createWebsiteAccount;
  const title =
    category === "dns"
      ? "Register DNS account"
      : category === "social"
        ? "Add social account"
        : "Add website";
  return (
    <EditButton
      title={title}
      eyebrow=""
      buttonLabel=""
      buttonIcon={
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 5v14M5 12h14"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      }
      buttonAriaLabel={title}
      buttonClassName="btn plus-icon-button dns-address-add-button"
      dialogClassName="dns-address-dialog"
    >
      <ActionForm
        action={createAction}
        submit={title}
        className={
          category === "dns"
            ? "dns-address-form dns-address-form--single-column"
            : "dns-address-form"
        }
      >
        <DnsAddressFields category={category} />
      </ActionForm>
    </EditButton>
  );
}

function AccountRowActions({
  category,
  record,
  canMoveUp,
  canMoveDown,
  searchActive,
  isReordering,
  onMove,
}: {
  category: DnsAddressCategory;
  record: DnsAddressRecord;
  canMoveUp: boolean;
  canMoveDown: boolean;
  searchActive: boolean;
  isReordering: boolean;
  onMove: (direction: -1 | 1) => void;
}) {
  const updateAction =
    category === "dns"
      ? updateDnsAddress
      : category === "social"
        ? updateSocialAccount
        : updateWebsiteAccount;
  const deleteAction =
    category === "dns"
      ? deleteDnsAddress
      : category === "social"
        ? deleteSocialAccount
        : deleteWebsiteAccount;
  const typeLabel =
    category === "dns"
      ? "DNS Account"
      : category === "social"
        ? "Social account"
        : "Website";

  return (
    <div className="dns-address-table-actions">
      {category === "dns" && (
        <div
          className="dns-address-order-actions"
          role="group"
          aria-label={`Reorder ${record.name}`}
        >
          <button
            className="dns-address-order-button"
            type="button"
            aria-label={`Move ${record.name} up`}
            title={searchActive ? "Clear search before moving rows" : "Move up"}
            disabled={!canMoveUp || searchActive || isReordering}
            onClick={() => onMove(-1)}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 19V5m-6 6 6-6 6 6" />
            </svg>
          </button>
          <button
            className="dns-address-order-button"
            type="button"
            aria-label={`Move ${record.name} down`}
            title={searchActive ? "Clear search before moving rows" : "Move down"}
            disabled={!canMoveDown || searchActive || isReordering}
            onClick={() => onMove(1)}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 5v14m6-6-6 6-6-6" />
            </svg>
          </button>
        </div>
      )}
      <EditButton
        title={`Edit ${record.name}`}
        eyebrow=""
        dialogClassName="dns-address-dialog"
        buttonIcon={<DnsEditIcon />}
      >
        <ActionForm
          action={updateAction.bind(null, record.id)}
          submit="Save changes"
          className={
            category === "dns"
              ? "dns-address-form dns-address-form--single-column"
              : "dns-address-form"
          }
        >
          <DnsAddressFields record={record} category={category} />
        </ActionForm>
      </EditButton>
      <DeleteButton
        action={deleteAction.bind(null, record.id)}
        what={`${typeLabel} "${record.name}"`}
      />
    </div>
  );
}

export function DnsAddressManager({
  records,
  category = "dns",
}: {
  records: DnsAddressRecord[];
  category?: DnsAddressCategory;
}) {
  const router = useRouter();
  const [isRefreshPending, startTransition] = useTransition();
  const categoryLabel =
    category === "dns" ? "DNS Account" : category === "social" ? "Social" : "Website";
  const [searchText, setSearchText] = useState("");
  const [query, setQuery] = useState("");
  const [reorderingId, setReorderingId] = useState<number | null>(null);
  const [orderError, setOrderError] = useState("");
  const normalizedQuery = query.toLowerCase();
  const filteredRecords = records.filter((record) =>
    !normalizedQuery ||
    [
      record.name,
      record.email,
      record.provider,
      record.platform,
      record.username,
      record.profileUrl,
      record.domain,
      record.registrar,
      record.hostingProvider,
      record.adminUrl,
      record.expiryDate,
      DNS_ADDRESS_STATUS_LABELS[record.status],
      record.links,
      record.purpose,
      record.dnsDetails,
      record.notes,
    ].some((value) => value?.toLowerCase().includes(normalizedQuery) ?? false),
  );
  const moveRecord = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (
      category !== "dns" ||
      normalizedQuery ||
      reorderingId !== null ||
      targetIndex < 0 ||
      targetIndex >= records.length
    ) {
      return;
    }

    const orderedRecords = [...records];
    [orderedRecords[index], orderedRecords[targetIndex]] = [
      orderedRecords[targetIndex],
      orderedRecords[index],
    ];
    setReorderingId(records[index].id);
    setOrderError("");
    try {
      const result = await reorderDnsAddressRecords(
        orderedRecords.map(({ id }) => id),
      );
      if (!result) {
        setOrderError("Could not move this row.");
        return;
      }
      if (result.error) {
        setOrderError(result.error);
        return;
      }
      startTransition(() => router.refresh());
    } catch (error) {
      setOrderError(
        error instanceof Error ? error.message : "Could not move this row.",
      );
    } finally {
      setReorderingId(null);
    }
  };
  const exportColumns =
    category === "dns"
      ? ["Account", "Email", "Provider or service", "Account status", "Purpose / ideas", "Related links", "Notes"]
      : category === "social"
        ? ["Account", "Platform", "Username / handle", "Login email", "Profile URL", "Status", "Notes"]
        : ["Website", "Domain", "Registrar", "Hosting provider", "Contact email", "Admin URL", "Renewal date", "Status", "Notes"];
  const exportSections: ExportSection[] = [
    {
      title: `${categoryLabel} accounts`,
      columns: exportColumns,
      rows: filteredRecords.map((record) =>
        category === "dns"
          ? [
              record.name,
              record.email ?? "",
              record.provider ?? "",
              DNS_ADDRESS_STATUS_LABELS[record.status],
              [record.purpose ?? "", record.dnsDetails ?? ""].filter(Boolean).join("\n"),
              record.links ?? "",
              record.notes ?? "",
            ]
          : category === "social"
            ? [
                record.name,
                record.platform ?? "",
                record.username ?? "",
                record.email ?? "",
                record.profileUrl ?? "",
                DNS_ADDRESS_STATUS_LABELS[record.status],
                record.notes ?? "",
              ]
            : [
                record.name,
                record.domain ?? "",
                record.registrar ?? "",
                record.hostingProvider ?? "",
                record.email ?? "",
                record.adminUrl ?? "",
                record.expiryDate ?? "",
                DNS_ADDRESS_STATUS_LABELS[record.status],
                record.notes ?? "",
              ],
      ),
    },
  ];

  return (
    <section className="dns-address-page">
      <AccountManagementTabs active={category} />
      <div className="dns-address-table-section" data-expandable-graph>
        <div className="dns-address-table-toolbar">
          {records.length > 0 && (
            <form
              className="log-management-search dns-address-search"
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                setQuery(searchText.trim().toLowerCase());
              }}
            >
              <label
                className="sr-only"
                htmlFor={`dns-address-search-${category}`}
              >
                Search {categoryLabel.toLowerCase()} accounts
              </label>
              <input
                id={`dns-address-search-${category}`}
                type="search"
                value={searchText}
                placeholder="Search account details"
                onChange={(event) => setSearchText(event.currentTarget.value)}
              />
              <button className="btn btn-secondary" type="submit">
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="10.8" cy="10.8" r="6.3" />
                  <path d="m15.5 15.5 4.2 4.2" />
                </svg>
                Search
              </button>
              {(query || searchText) && (
                <button
                  className="dns-address-search-clear"
                  type="button"
                  onClick={() => {
                    setSearchText("");
                    setQuery("");
                  }}
                >
                  Clear
                </button>
              )}
            </form>
          )}
          <div className="dns-address-table-toolbar-actions">
            {records.length > 0 && (
              <DataExportMenu
                title={`${categoryLabel} accounts`}
                sections={exportSections}
              />
            )}
            <DnsAddressCreateButton category={category} />
            {records.length > 0 && (
              <GraphExpandButton viewName={`${categoryLabel.toLowerCase()} table`} />
            )}
          </div>
        </div>
        {orderError && (
          <p className="error dns-address-order-error" role="alert">
            {orderError}
          </p>
        )}
        {records.length === 0 ? (
          <p className="empty dns-address-empty">
            No {categoryLabel.toLowerCase()} accounts yet. Add one to get started.
          </p>
        ) : filteredRecords.length === 0 ? (
          <p className="dns-address-search-empty" role="status">
            No {categoryLabel.toLowerCase()} accounts match “{query}”.
          </p>
        ) : (
          <div
            className={`dns-address-table-wrap${category === "dns" || category === "social" || category === "website" ? " dns-address-table-wrap--decorated" : ""}`}
          >
            <table
              className={`dns-address-table dns-address-table--${category}`}
              aria-label={`Registered ${categoryLabel.toLowerCase()} accounts`}
              aria-busy={reorderingId !== null || isRefreshPending}
            >
              <thead>
                <tr>
                  {category === "dns" ? (
                    <>
                      <th scope="col">
                        <span className="dns-address-header-label">Account name</span>
                      </th>
                      <th scope="col">
                        <span className="dns-address-header-label">Email address</span>
                      </th>
                      <th scope="col">
                        <span className="dns-address-header-label">Provider or service</span>
                      </th>
                      <th scope="col">
                        <span className="dns-address-header-label">Related links</span>
                      </th>
                      <th scope="col">
                        <span className="dns-address-header-label">Purpose / ideas</span>
                      </th>
                      <th scope="col">
                        <span className="dns-address-header-label">Account status</span>
                      </th>
                      <th scope="col">
                        <span className="dns-address-header-label">Notes</span>
                      </th>
                      <th scope="col">
                        <span className="dns-address-header-label">Password / recovery</span>
                      </th>
                    </>
                  ) : category === "social" ? (
                    <>
                      <th scope="col">
                        <span className="dns-address-header-label">Account</span>
                      </th>
                      <th scope="col">
                        <span className="dns-address-header-label">Platform</span>
                      </th>
                      <th scope="col">
                        <span className="dns-address-header-label">Username / handle</span>
                      </th>
                      <th scope="col">
                        <span className="dns-address-header-label">Status</span>
                      </th>
                      <th scope="col">
                        <span className="dns-address-header-label">Profile</span>
                      </th>
                      <th scope="col">
                        <span className="dns-address-header-label">Notes &amp; security</span>
                      </th>
                    </>
                  ) : (
                    <>
                      <th scope="col">
                        <span className="dns-address-header-label">Website</span>
                      </th>
                      <th scope="col">
                        <span className="dns-address-header-label">Domain</span>
                      </th>
                      <th scope="col">
                        <span className="dns-address-header-label">Registrar / hosting</span>
                      </th>
                      <th scope="col">
                        <span className="dns-address-header-label">Status</span>
                      </th>
                      <th scope="col">
                        <span className="dns-address-header-label">Admin URL</span>
                      </th>
                      <th scope="col">
                        <span className="dns-address-header-label">Renewal date</span>
                      </th>
                      <th scope="col">
                        <span className="dns-address-header-label">Contact, notes &amp; security</span>
                      </th>
                    </>
                  )}
                  <th scope="col">
                    <span className="dns-address-header-label">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((record, index) => (
                  <tr key={record.id} aria-busy={reorderingId === record.id || undefined}>
                    {category === "dns" ? (
                      <>
                        <td title={record.name}><strong>{record.name}</strong></td>
                        <td title={record.email || undefined}>{record.email || <span className="dns-address-table-empty">—</span>}</td>
                        <td title={record.provider || undefined}>{record.provider || <span className="dns-address-table-empty">—</span>}</td>
                        <td><DnsAddressLinks value={record.links ?? ""} /></td>
                        <td>
                          {record.purpose || record.dnsDetails ? (
                            <div className="dns-address-table-purpose">
                              {record.purpose && <p className="dns-address-table-text" title={record.purpose}>{record.purpose}</p>}
                              {record.dnsDetails && <p className="dns-address-table-text" title={record.dnsDetails}>{record.dnsDetails}</p>}
                            </div>
                          ) : <span className="dns-address-table-empty">—</span>}
                        </td>
                        <td><span className={`dns-address-status is-${record.status}`}>{DNS_ADDRESS_STATUS_LABELS[record.status]}</span></td>
                        <td>
                          {record.notes ? <span title={record.notes}>{record.notes}</span> : <span className="dns-address-table-empty">—</span>}
                        </td>
                        <td><DnsAddressSecret id={record.id} hasSecret={record.hasSecret} /></td>
                      </>
                    ) : category === "social" ? (
                      <>
                        <td>
                          <div className="dns-address-table-account">
                            <strong>{record.name}</strong>
                            {record.email && <span>{record.email}</span>}
                          </div>
                        </td>
                        <td>{record.platform}</td>
                        <td>{record.username || <span className="dns-address-table-empty">—</span>}</td>
                        <td><span className={`dns-address-status is-${record.status}`}>{DNS_ADDRESS_STATUS_LABELS[record.status]}</span></td>
                        <td><DnsAddressLinks value={record.profileUrl ?? ""} /></td>
                        <td>
                          <div className="dns-address-table-notes">
                            {record.notes && <p className="dns-address-table-text">{record.notes}</p>}
                            <DnsAddressSecret id={record.id} hasSecret={record.hasSecret} />
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td><strong>{record.name}</strong></td>
                        <td>{record.domain}</td>
                        <td>
                          <div className="dns-address-table-account">
                            {record.registrar && <span>Registrar: {record.registrar}</span>}
                            {record.hostingProvider && <span>Hosting: {record.hostingProvider}</span>}
                            {!record.registrar && !record.hostingProvider && <span className="dns-address-table-empty">—</span>}
                          </div>
                        </td>
                        <td><span className={`dns-address-status is-${record.status}`}>{DNS_ADDRESS_STATUS_LABELS[record.status]}</span></td>
                        <td><DnsAddressLinks value={record.adminUrl ?? ""} /></td>
                        <td>{record.expiryDate || <span className="dns-address-table-empty">—</span>}</td>
                        <td>
                          <div className="dns-address-table-notes">
                            {record.email && <p className="dns-address-table-text">{record.email}</p>}
                            {record.notes && <p className="dns-address-table-text">{record.notes}</p>}
                            <DnsAddressSecret id={record.id} hasSecret={record.hasSecret} />
                          </div>
                        </td>
                      </>
                    )}
                    <td>
                      <AccountRowActions
                        category={category}
                        record={record}
                        canMoveUp={index > 0}
                        canMoveDown={index < filteredRecords.length - 1}
                        searchActive={Boolean(normalizedQuery)}
                        isReordering={reorderingId !== null || isRefreshPending}
                        onMove={(direction) => {
                          void moveRecord(index, direction);
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
