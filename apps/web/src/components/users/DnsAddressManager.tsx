"use client";

import { ActionForm } from "@/components/common/ActionForm";
import { DeleteButton, EditButton } from "@/components/common/Buttons";
import { DataExportMenu, type ExportSection } from "@/components/common/DataExportMenu";
import { GraphExpandButton } from "@/components/common/GraphExpandButton";
import {
  DNS_ADDRESS_STATUSES,
  DNS_ADDRESS_STATUS_LABELS,
  type DnsAddressRecord,
} from "@app/types";
import {
  createDnsAddress,
  deleteDnsAddress,
  updateDnsAddress,
} from "@/app/dashboard/actions";
import { DnsAddressSecret } from "./DnsAddressSecret";

function DnsEditIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 20h4l11-11a2.1 2.1 0 0 0-3-3L5 17v3Z" />
      <path d="m14.5 7.5 3 3" />
    </svg>
  );
}

function DnsDeleteIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5" />
    </svg>
  );
}

function DnsAddressFields({ record }: { record?: DnsAddressRecord }) {
  return (
    <>
      <label className="dns-address-form-field">
        <span>Account name <span className="required-field-marker" aria-hidden="true">*</span></span>
        <input
          name="name"
          defaultValue={record?.name ?? ""}
          placeholder="e.g. Personal Gmail"
          maxLength={120}
          required
        />
      </label>
      <label className="dns-address-form-field">
        <span>Email address <span className="required-field-marker" aria-hidden="true">*</span></span>
        <input
          name="email"
          type="email"
          defaultValue={record?.email ?? ""}
          placeholder="e.g. abc@gmail.com"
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
        <span>Account status</span>
        <select name="status" defaultValue="" required>
          <option value="" disabled>Select a status</option>
          {DNS_ADDRESS_STATUSES.map((status) => (
            <option key={status} value={status}>
              {DNS_ADDRESS_STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </label>
      <label className="dns-address-form-field dns-address-form-full">
        <span>Related links <small>Enter one URL per line</small></span>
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
          defaultValue={[record?.purpose, record?.dnsDetails].filter(Boolean).join("\n")}
          placeholder="What this account is used for, including domain or DNS details"
        />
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
          placeholder={record?.hasSecret ? "Leave blank to keep the saved secret" : "Optional; encrypted before storage"}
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
          <span>Current password <small>Required only when saving or clearing a secret</small></span>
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
  const links = value.split(/\r?\n/).map((link) => link.trim()).filter(Boolean);
  if (!links.length) return <span className="dns-address-table-empty">—</span>;
  return (
    <ul className="dns-address-table-links">
      {links.map((link, index) => {
        const href = safeLink(link);
        return (
          <li key={`${link}-${index}`}>
            {href ? (
              <a href={href} target="_blank" rel="noopener noreferrer">{link}</a>
            ) : (
              link
            )}
          </li>
        );
      })}
    </ul>
  );
}

function DnsAddressCreateButton() {
  return (
    <EditButton
      title="Register account"
      eyebrow=""
      buttonLabel=""
      buttonIcon={(
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 5v14M5 12h14"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      )}
      buttonAriaLabel="Register account"
      buttonClassName="btn plus-icon-button dns-address-add-button"
      dialogClassName="dns-address-dialog"
    >
      <ActionForm
        action={createDnsAddress}
        submit="Save account"
        className="dns-address-form"
      >
        <DnsAddressFields />
      </ActionForm>
    </EditButton>
  );
}

export function DnsAddressManager({ records }: { records: DnsAddressRecord[] }) {
  const exportSections: ExportSection[] = [
    {
      title: "Accounts",
      columns: [
        "Account",
        "Email",
        "Provider or service",
        "Account status",
        "Purpose / ideas",
        "Related links",
        "Notes",
      ],
      rows: records.map((record) => [
        record.name,
        record.email ?? "",
        record.provider ?? "",
        DNS_ADDRESS_STATUS_LABELS[record.status],
        [
          record.purpose ? `Purpose: ${record.purpose}` : "",
          record.dnsDetails ? `Domain / DNS: ${record.dnsDetails}` : "",
        ].filter(Boolean).join("\n"),
        record.links ?? "",
        record.notes ?? "",
      ]),
    },
  ];

  return (
    <section className="dns-address-page">
      <header className="dns-address-page-heading">
        <div>
          <p className="eyebrow">ACCOUNT MANAGEMENT</p>
          <h2>DNS Address</h2>
          <p className="section-copy">
            Keep account details, connected links, domain notes, and related ideas together.
            Saved passwords and recovery secrets are encrypted and only revealed after password confirmation.
          </p>
        </div>
      </header>

      <div className="dns-address-table-section" data-expandable-graph>
        <div className="dns-address-table-toolbar">
          <DnsAddressCreateButton />
          {records.length > 0 && (
            <>
              <DataExportMenu title="DNS Address accounts" sections={exportSections} />
              <GraphExpandButton viewName="account table" />
            </>
          )}
        </div>
        {records.length === 0 ? (
          <p className="empty dns-address-empty">No accounts or DNS records yet. Register one to get started.</p>
        ) : (
          <div className="dns-address-table-wrap">
            <table className="dns-address-table" aria-label="Registered accounts and DNS details">
              <thead>
                <tr>
                  <th scope="col">Account</th>
                  <th scope="col">Account status</th>
                  <th scope="col">Purpose / ideas</th>
                  <th scope="col">Related links</th>
                  <th scope="col">Notes &amp; security</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id}>
                    <td>
                      <div className="dns-address-table-account">
                        <strong>{record.name}</strong>
                        {record.email && <span>{record.email}</span>}
                        {record.provider && <span>{record.provider}</span>}
                      </div>
                    </td>
                    <td>
                      <span className={`dns-address-status is-${record.status}`}>
                        {DNS_ADDRESS_STATUS_LABELS[record.status]}
                      </span>
                    </td>
                    <td>
                      {record.purpose || record.dnsDetails ? (
                        <div className="dns-address-table-purpose">
                          {record.purpose && (
                            <p className="dns-address-table-text">
                              <strong>Purpose:</strong> {record.purpose}
                            </p>
                          )}
                          {record.dnsDetails && (
                            <p className="dns-address-table-text">
                              <strong>Domain / DNS:</strong> {record.dnsDetails}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="dns-address-table-empty">—</span>
                      )}
                    </td>
                    <td><DnsAddressLinks value={record.links ?? ""} /></td>
                    <td>
                      <div className="dns-address-table-notes">
                        {record.notes && <p className="dns-address-table-text">{record.notes}</p>}
                        <DnsAddressSecret id={record.id} hasSecret={record.hasSecret} />
                      </div>
                    </td>
                    <td>
                      <div className="dns-address-table-actions">
                        <EditButton
                          title={`Edit ${record.name}`}
                          eyebrow=""
                          dialogClassName="dns-address-dialog"
                          buttonIcon={<DnsEditIcon />}
                        >
                          <ActionForm
                            action={updateDnsAddress.bind(null, record.id)}
                            submit="Save changes"
                            className="dns-address-form"
                          >
                            <DnsAddressFields record={record} />
                          </ActionForm>
                        </EditButton>
                        <DeleteButton
                          action={deleteDnsAddress.bind(null, record.id)}
                          what={`DNS Address record "${record.name}"`}
                          buttonIcon={<DnsDeleteIcon />}
                        />
                      </div>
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
