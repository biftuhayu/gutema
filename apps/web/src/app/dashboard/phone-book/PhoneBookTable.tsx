'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { PHONE_BOOK_GROUPS, type PhoneBookContact, type PhoneBookGroup } from '@app/types';
import { ActionForm } from '@/components/common/ActionForm';
import { DeleteButton, EditButton, StatusSelect } from '@/components/common/Buttons';
import { PhoneBookExportButtons } from './PhoneBookExportButtons';
import {
  createPhoneBookEntry,
  deletePhoneBookEntry,
  updatePhoneBookGroup,
  updatePhoneBookEntry,
} from '../actions';

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

type PageItem = number | 'ellipsis';

function getGroupLabel(group: PhoneBookGroup) {
  return PHONE_BOOK_GROUPS.find((option) => option.value === group)?.label ?? 'Other';
}

function getPageItems(currentPage: number, pageCount: number): PageItem[] {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }
  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, 'ellipsis', pageCount];
  }
  if (currentPage >= pageCount - 3) {
    return [1, 'ellipsis', ...Array.from({ length: 5 }, (_, index) => pageCount - 4 + index)];
  }
  return [1, 'ellipsis', currentPage - 1, currentPage, currentPage + 1, 'ellipsis', pageCount];
}

function ContactFields({
  phone = '',
  name = '',
  group = 'other',
  remark = '',
}: {
  phone?: string;
  name?: string;
  group?: PhoneBookGroup;
  remark?: string;
}) {
  return (
    <>
      <label>
        <span className="phone-book-field-label">Name<span className="required-field-marker" aria-hidden="true">*</span></span>
        <input name="name" defaultValue={name} maxLength={255} required />
      </label>
      <label>
        <span className="phone-book-field-label">Phone<span className="required-field-marker" aria-hidden="true">*</span></span>
        <input name="phone" type="tel" defaultValue={phone} maxLength={40} required />
      </label>
      <label>
        <span className="phone-book-field-label">Group<span className="required-field-marker" aria-hidden="true">*</span></span>
        <select name="group" defaultValue={group} required>
          {PHONE_BOOK_GROUPS.map(({ value, label }) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>
      <label>
        <span className="phone-book-field-label">Remark</span>
        <textarea name="remark" defaultValue={remark} maxLength={2000} rows={3} />
      </label>
    </>
  );
}

export function PhoneBookTable({
  contacts,
  canManage,
  withoutRemarks,
  suggestion,
}: {
  contacts: PhoneBookContact[];
  canManage: boolean;
  withoutRemarks: number;
  suggestion: string;
}) {
  const [query, setQuery] = useState('');
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [pageInput, setPageInput] = useState('');
  const [groupFilter, setGroupFilter] = useState<PhoneBookGroup | 'all'>('all');
  const [missingRemarksOnly, setMissingRemarksOnly] = useState(false);
  const [pendingContactId, setPendingContactId] = useState<number | null>(null);
  const [isMaximized, setIsMaximized] = useState(false);
  const normalizedQuery = query.trim().toLowerCase();
  const reviewFilterActive = missingRemarksOnly && withoutRemarks > 0;
  const firstMissingContact = contacts.find((contact) => !contact.remark?.trim());
  const filteredContacts = contacts.filter((contact) =>
    (!reviewFilterActive || !contact.remark?.trim()) &&
    (groupFilter === 'all' || contact.group === groupFilter) &&
    [contact.name, contact.phone, getGroupLabel(contact.group), contact.remark]
      .some((value) => value?.toLowerCase().includes(normalizedQuery)),
  );
  const pageCount = Math.max(1, Math.ceil(filteredContacts.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const firstContact = filteredContacts.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const lastContact = Math.min(currentPage * pageSize, filteredContacts.length);
  const visibleContacts = filteredContacts.slice(firstContact - 1, lastContact);
  const pageItems = getPageItems(currentPage, pageCount);

  useEffect(() => {
    if (pendingContactId === null) return;
    const row = document.getElementById(`phone-book-contact-${pendingContactId}`);
    if (row) {
      row.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setPendingContactId(null);
    }
  }, [pendingContactId, visibleContacts]);

  useEffect(() => {
    if (!isMaximized) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMaximized(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMaximized]);

  function navigateToPage(nextPage: number) {
    setPage(nextPage);
    setPageInput('');
  }

  function handlePageSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const requestedPage = Number(pageInput);
    if (Number.isInteger(requestedPage) && requestedPage >= 1 && requestedPage <= pageCount) {
      navigateToPage(requestedPage);
    }
  }

  function showMissingRemarkRows() {
    if (!firstMissingContact) return;
    setMissingRemarksOnly(true);
    setGroupFilter('all');
    setQuery('');
    setPage(1);
    setPageInput('');
    setPendingContactId(firstMissingContact.id);
  }

  return (
    <>
      {withoutRemarks > 0 && firstMissingContact && (
        <aside className="phone-book-suggestion" aria-label="Suggested next step">
          <div>
            <p className="phone-book-suggestion-label">Suggested next step</p>
            <p>{suggestion}</p>
          </div>
          <a
            href={`#phone-book-contact-${firstMissingContact.id}`}
            className="phone-book-review-link"
            aria-label={`Show ${withoutRemarks} contacts without remarks`}
            aria-controls="phone-book-table"
            aria-current={reviewFilterActive ? 'location' : undefined}
            onClick={showMissingRemarkRows}
          >
            {withoutRemarks} to review
          </a>
        </aside>
      )}
      <section
        className={`panel scroll phone-book-table-wrap${isMaximized ? ' is-maximized' : ''}`}
        id="phone-book-table"
        aria-label="Phone book contacts"
      >
      <div className="phone-book-table-toolbar">
        <div className="phone-book-table-search">
          <p className="meta" aria-live="polite">
            {filteredContacts.length === contacts.length
              ? `${contacts.length} ${contacts.length === 1 ? 'contact' : 'contacts'}`
              : `Showing ${filteredContacts.length} of ${contacts.length} contacts`}
          </p>
          <form
            className="phone-book-search"
            onSubmit={(event) => {
              event.preventDefault();
              event.currentTarget.querySelector<HTMLInputElement>('input[type="search"]')?.blur();
            }}
          >
            <input
              type="search"
              value={query}
              aria-label="Search contacts by name, phone, or remark"
              placeholder="Name, phone, or remark"
              onChange={(event) => {
                setQuery(event.currentTarget.value);
                setPage(1);
                setPageInput('');
              }}
            />
            <button type="submit" className="phone-book-search-button">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="6.5" />
                <path d="m16 16 4 4" />
              </svg>
              Search
            </button>
          </form>
          {reviewFilterActive && (
            <button
              type="button"
              className="link phone-book-clear-filter"
              onClick={() => {
                setMissingRemarksOnly(false);
                setGroupFilter('all');
                setQuery('');
                setPage(1);
                setPageInput('');
              }}
            >
              Show all contacts
            </button>
          )}
        </div>
        <label className="phone-book-group-filter">
          Group by
          <select
            aria-label="Filter contacts by group"
            value={groupFilter}
            onChange={(event) => {
              const nextGroup = event.currentTarget.value;
              if (nextGroup === 'all') {
                setGroupFilter('all');
              } else {
                const match = PHONE_BOOK_GROUPS.find(({ value }) => value === nextGroup);
                if (match) setGroupFilter(match.value);
              }
              setPage(1);
              setPageInput('');
            }}
          >
            <option value="all">All groups</option>
            {PHONE_BOOK_GROUPS.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <PhoneBookExportButtons contacts={filteredContacts} />
        {canManage && (
          <EditButton
            title=""
            eyebrow="PHONE BOOK"
            buttonLabel=""
            buttonAriaLabel="Register a contact"
            buttonIcon={(
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
            )}
            buttonClassName="table-add-icon-button"
            dialogClassName="phone-book-dialog"
          >
            <ActionForm
              action={createPhoneBookEntry}
              submit="Save contact"
              className="stack phone-book-form"
            >
              <ContactFields />
            </ActionForm>
          </EditButton>
        )}
        <div className="phone-book-table-view-controls" role="group" aria-label="Table display controls">
          <button
            type="button"
            className="btn btn-secondary phone-book-table-icon-button"
            aria-label={isMaximized ? 'Restore table size' : 'Maximize table'}
            title={isMaximized ? 'Restore table size' : 'Maximize table'}
            aria-pressed={isMaximized}
            onClick={() => {
              setIsMaximized(!isMaximized);
            }}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              {isMaximized ? (
                <path d="M9 4v5H4M15 4v5h5M4 15h5v5M20 15h-5v5" />
              ) : (
                <path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3M21 16v3a2 2 0 0 1-2 2h-3" />
              )}
            </svg>
          </button>
        </div>
      </div>
      <div id="phone-book-table-data" className="phone-book-table-data">
        <div className="scroll phone-book-table-scroll">
          {filteredContacts.length > 0 ? (
            <table className="phone-book-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Phone</th>
                  <th scope="col">Remark</th>
                  <th scope="col">Group</th>
                  {canManage && <th scope="col" className="phone-book-actions-heading">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {visibleContacts.map((contact) => (
                  <tr id={`phone-book-contact-${contact.id}`} key={contact.id}>
                    <td>{contact.name}</td>
                    <td><a href={`tel:${contact.phone}`}>{contact.phone}</a></td>
                    <td>{contact.remark?.trim() || '—'}</td>
                    <td className="phone-book-group-cell">
                      {canManage ? (
                        <StatusSelect
                          action={updatePhoneBookGroup.bind(null, contact.id)}
                          name="group"
                          value={contact.group}
                          options={PHONE_BOOK_GROUPS.map(({ value, label }) => ({ value, label }))}
                          ariaLabel={`Group for ${contact.name}`}
                        />
                      ) : getGroupLabel(contact.group)}
                    </td>
                    {canManage && (
                      <td className="phone-book-actions-cell">
                        <div className="phone-book-actions" role="group" aria-label={`${contact.name} actions`}>
                          <EditButton title="Edit contact" eyebrow="">
                            <ActionForm
                              action={updatePhoneBookEntry.bind(null, contact.id)}
                              submit="Save changes"
                              className="stack phone-book-edit-form"
                            >
                              <ContactFields
                                name={contact.name}
                                phone={contact.phone}
                                group={contact.group}
                                remark={contact.remark ?? ''}
                              />
                            </ActionForm>
                          </EditButton>
                          <DeleteButton
                            action={deletePhoneBookEntry.bind(null, contact.id)}
                            what={contact.name}
                          />
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : contacts.length > 0 ? (
            <p className="phone-book-empty" role="status">No contacts match “{query.trim()}”.</p>
          ) : (
            <p className="phone-book-empty">No contacts have been added yet.</p>
          )}
        </div>
        {filteredContacts.length > 0 && (
          <nav className="phone-book-pagination" aria-label="Phone book table pagination">
          <p aria-live="polite">Total records: {filteredContacts.length}</p>
          <div className="phone-book-pagination-pages">
            <button
              type="button"
              className="phone-book-page-button navigation"
              aria-label="Previous page"
              onClick={() => navigateToPage(currentPage - 1)}
              disabled={currentPage <= 1}
            >
              Previous
            </button>
            {pageItems.map((item, index) => item === 'ellipsis' ? (
              <span className="phone-book-pagination-ellipsis" aria-hidden="true" key={`ellipsis-${index}`}>…</span>
            ) : (
              <button
                type="button"
                className={`phone-book-page-button${currentPage === item ? ' is-current' : ''}`}
                aria-label={`Page ${item}`}
                aria-current={currentPage === item ? 'page' : undefined}
                key={item}
                onClick={() => navigateToPage(item)}
              >
                {item}
              </button>
            ))}
            <button
              type="button"
              className="phone-book-page-button navigation"
              aria-label="Next page"
              onClick={() => navigateToPage(currentPage + 1)}
              disabled={currentPage >= pageCount}
            >
              Next
            </button>
            <span className="phone-book-page-count" aria-live="polite">Page {currentPage} of {pageCount}</span>
          </div>
          <div className="phone-book-pagination-options">
            <label className="phone-book-page-size">
              <span className="sr-only">Rows per page</span>
              <select
                aria-label="Rows per page"
                value={pageSize}
                onChange={(event) => {
                  const nextPageSize = Number(event.currentTarget.value);
                  if (PAGE_SIZE_OPTIONS.some((option) => option === nextPageSize)) {
                    setPageSize(nextPageSize);
                    setPage(1);
                    setPageInput('');
                  }
                }}
              >
                {PAGE_SIZE_OPTIONS.map((size, index) => (
                  <option key={size} value={size}>
                    {size} / page{index === 0 ? ' (Min)' : index === PAGE_SIZE_OPTIONS.length - 1 ? ' (Max)' : ''}
                  </option>
                ))}
              </select>
            </label>
            <form className="phone-book-page-jump" onSubmit={handlePageSubmit}>
              <input
                type="number"
                aria-label="Go to page number"
                min={1}
                max={pageCount}
                step={1}
                required
                value={pageInput}
                onChange={(event) => setPageInput(event.currentTarget.value)}
              />
              <button type="submit">Go</button>
            </form>
          </div>
          </nav>
        )}
      </div>
      </section>
    </>
  );
}
