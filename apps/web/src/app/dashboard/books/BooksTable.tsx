'use client';

import { useEffect, useState } from 'react';
import type { Book } from '@app/types';
import { ActionForm } from '@/components/common/ActionForm';
import { DeleteButton, EditButton } from '@/components/common/Buttons';
import { BookExportButtons } from './BookExportButtons';
import { createBook, deleteBook, updateBook } from '../actions';

const PAGE_SIZE = 10;

function BookFields({ book }: { book?: Book }) {
  return (
    <>
      <label>
        <span className="phone-book-field-label">Title<span className="required-field-marker" aria-hidden="true">*</span></span>
        <input name="title" defaultValue={book?.title ?? ''} maxLength={255} required />
      </label>
      <label>
        <span className="phone-book-field-label">Author<span className="required-field-marker" aria-hidden="true">*</span></span>
        <input name="author" defaultValue={book?.author ?? ''} maxLength={255} required />
      </label>
      <label>
        <span>ISBN</span>
        <input name="isbn" defaultValue={book?.isbn ?? ''} maxLength={30} />
      </label>
      <label>
        <span>Publisher</span>
        <input name="publisher" defaultValue={book?.publisher ?? ''} maxLength={255} />
      </label>
      <label>
        <span>Category</span>
        <input name="category" defaultValue={book?.category ?? ''} maxLength={100} placeholder="e.g. History" />
      </label>
      <label>
        <span>Publication year</span>
        <input
          name="publishedYear"
          type="number"
          min={0}
          max={9999}
          step={1}
          defaultValue={book?.publishedYear ?? ''}
        />
      </label>
      <label>
        <span>Bought date</span>
        <input name="boughtDate" type="date" defaultValue={book?.boughtDate ?? ''} />
      </label>
      <label>
        <span>Price (ETB)</span>
        <input
          name="price"
          type="number"
          min={0}
          step="0.01"
          inputMode="decimal"
          defaultValue={book?.price ?? ''}
        />
      </label>
      <label>
        <span className="phone-book-field-label">Copies<span className="required-field-marker" aria-hidden="true">*</span></span>
        <input
          name="quantity"
          type="number"
          min={0}
          max={100000}
          step={1}
          defaultValue={book?.quantity ?? 1}
          required
        />
      </label>
      <label className="book-notes-field">
        <span>Notes</span>
        <textarea name="notes" defaultValue={book?.notes ?? ''} maxLength={2000} rows={3} />
      </label>
    </>
  );
}

export function BooksTable({ books, canManage }: { books: Book[]; canManage: boolean }) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [isMaximized, setIsMaximized] = useState(false);
  const normalizedQuery = query.trim().toLowerCase();
  const filteredBooks = books.filter((book) =>
    [book.title, book.author, book.isbn, book.publisher, book.category, book.notes]
      .some((value) => value?.toLowerCase().includes(normalizedQuery)),
  );
  const pageCount = Math.max(1, Math.ceil(filteredBooks.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visibleBooks = filteredBooks.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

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

  return (
    <section
      className={`panel scroll phone-book-table-wrap${isMaximized ? ' is-maximized' : ''}`}
      aria-label="Book collection"
    >
      <div className="phone-book-table-toolbar">
        <div className="phone-book-table-search">
          <p className="meta" aria-live="polite">
            {filteredBooks.length === books.length
              ? `${books.length} ${books.length === 1 ? 'book' : 'books'}`
              : `Showing ${filteredBooks.length} of ${books.length} books`}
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
              aria-label="Search books by title, author, ISBN, publisher, or category"
              placeholder="Title, author, ISBN, or category"
              onChange={(event) => {
                setQuery(event.currentTarget.value);
                setPage(1);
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
        </div>
        <BookExportButtons books={filteredBooks} />
        {canManage && (
          <EditButton
            title=""
            eyebrow="BOOK CATALOG"
            buttonLabel=""
            buttonAriaLabel="Add a book"
            buttonIcon={(
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
            )}
            buttonClassName="table-add-icon-button"
            dialogClassName="book-dialog"
          >
            <ActionForm action={createBook} submit="Save book" className="stack book-form">
              <BookFields />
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
            onClick={() => setIsMaximized(!isMaximized)}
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

      <div className="phone-book-table-data">
        <div className="scroll phone-book-table-scroll">
          {visibleBooks.length > 0 ? (
            <table className="phone-book-table book-table">
              <thead>
                <tr>
                  <th scope="col">Title</th>
                  <th scope="col">Author</th>
                  <th scope="col">ISBN</th>
                  <th scope="col">Category</th>
                  <th scope="col">Publisher</th>
                  <th scope="col">Year</th>
                  <th scope="col">Bought date</th>
                  <th scope="col">Price (ETB)</th>
                  <th scope="col">Copies</th>
                  {canManage && <th scope="col" className="phone-book-actions-heading">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {visibleBooks.map((book) => (
                  <tr key={book.id}>
                    <td className="book-title-cell">{book.title}</td>
                    <td>{book.author}</td>
                    <td>{book.isbn || '—'}</td>
                    <td>{book.category || '—'}</td>
                    <td>{book.publisher || '—'}</td>
                    <td>{book.publishedYear ?? '—'}</td>
                    <td>{book.boughtDate || '—'}</td>
                    <td>{book.price == null ? '—' : new Intl.NumberFormat('en-ET', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(book.price)}</td>
                    <td><span className="book-copy-count">{book.quantity}</span></td>
                    {canManage && (
                      <td className="phone-book-actions-cell">
                        <div className="phone-book-actions" role="group" aria-label={`${book.title} actions`}>
                          <EditButton title={`Edit ${book.title}`} buttonClassName="link">
                            <ActionForm
                              action={updateBook.bind(null, book.id)}
                              submit="Save changes"
                              className="stack book-form"
                            >
                              <BookFields book={book} />
                            </ActionForm>
                          </EditButton>
                          <DeleteButton
                            action={deleteBook.bind(null, book.id)}
                            what={`book "${book.title}"`}
                          />
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="phone-book-empty" role="status">
              {books.length > 0 ? `No books match “${query.trim()}”.` : 'No books have been added yet.'}
            </p>
          )}
        </div>

        {filteredBooks.length > 0 && (
          <nav className="phone-book-pagination" aria-label="Book table pagination">
            <p aria-live="polite">
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filteredBooks.length)} of {filteredBooks.length}
            </p>
            <div className="phone-book-pagination-pages">
              <button
                type="button"
                className="phone-book-page-button navigation"
                aria-label="Previous page"
                disabled={currentPage === 1}
                onClick={() => setPage(currentPage - 1)}
              >
                Previous
              </button>
              <span className="phone-book-page-count">Page {currentPage} of {pageCount}</span>
              <button
                type="button"
                className="phone-book-page-button navigation"
                aria-label="Next page"
                disabled={currentPage === pageCount}
                onClick={() => setPage(currentPage + 1)}
              >
                Next
              </button>
            </div>
          </nav>
        )}
      </div>
    </section>
  );
}
