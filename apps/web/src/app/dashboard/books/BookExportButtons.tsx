'use client';

import { useState } from 'react';
import type { Book } from '@app/types';

type ExportFormat = 'csv' | 'excel' | 'pdf';

function downloadFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvCell(value: string | number) {
  const text = String(value);
  const safeText = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

function getRows(books: Book[]) {
  return books.map((book) => ({
    title: book.title,
    author: book.author,
    isbn: book.isbn ?? '',
    category: book.category ?? '',
    publisher: book.publisher ?? '',
    year: book.publishedYear ?? '',
    boughtDate: book.boughtDate ?? '',
    price: book.price ?? '',
    quantity: book.quantity,
  }));
}

function downloadCsv(books: Book[]) {
  const rows = [
    ['Title', 'Author', 'ISBN', 'Category', 'Publisher', 'Year', 'Bought date', 'Price (ETB)', 'Copies'],
    ...Object.values(getRows(books)).map((row) => Object.values(row)),
  ];
  const content = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
  downloadFile(
    new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8' }),
    'book-catalog.csv',
  );
}

async function downloadExcel(books: Book[]) {
  const ExcelJS = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Gutema Wendimu Tokon';
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet('Book catalog');
  worksheet.columns = [
    { header: 'Title', key: 'title', width: 36 },
    { header: 'Author', key: 'author', width: 28 },
    { header: 'ISBN', key: 'isbn', width: 20 },
    { header: 'Category', key: 'category', width: 20 },
    { header: 'Publisher', key: 'publisher', width: 30 },
    { header: 'Year', key: 'year', width: 12 },
    { header: 'Bought date', key: 'boughtDate', width: 16 },
    { header: 'Price (ETB)', key: 'price', width: 18, style: { numFmt: '#,##0.00' } },
    { header: 'Copies', key: 'quantity', width: 12 },
  ];
  worksheet.addRows(getRows(books));
  worksheet.views = [{ state: 'frozen', ySplit: 1 }];
  worksheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: 9 },
  };
  worksheet.getRow(1).font = { bold: true, color: { argb: 'FF17365D' } };
  worksheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFD3E3FD' },
  };
  worksheet.getRow(1).alignment = { vertical: 'middle' };

  const buffer = await workbook.xlsx.writeBuffer();
  downloadFile(
    new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    'book-catalog.xlsx',
  );
}

async function downloadPdf(books: Book[]) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 10;
  const tableWidth = pageWidth - margin * 2;
  const fractions = [.145, .125, .11, .11, .13, .06, .12, .12, .08];
  const columnWidths = fractions.map((fraction) => tableWidth * fraction);
  const titles = ['Title', 'Author', 'ISBN', 'Category', 'Publisher', 'Year', 'Bought date', 'Price (ETB)', 'Copies'];
  const priceFormat = new Intl.NumberFormat('en-ET', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  let y = margin;

  const drawTableHeader = () => {
    pdf.setDrawColor(190, 204, 224);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(7.5);
    let x = margin;
    titles.forEach((title, index) => {
      pdf.setFillColor(211, 227, 253);
      pdf.rect(x, y, columnWidths[index], 9, 'FD');
      pdf.setTextColor(23, 54, 93);
      pdf.text(title, x + 1.5, y + 6);
      x += columnWidths[index];
    });
    y += 9;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.5);
    pdf.setTextColor(35, 42, 55);
  };

  const drawPageHeading = () => {
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(17);
    pdf.setTextColor(31, 57, 91);
    pdf.text('Book catalog', margin, y + 6);
    y += 11;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.5);
    pdf.setTextColor(100, 108, 120);
    pdf.text(
      `${books.length} ${books.length === 1 ? 'book' : 'books'} · Exported ${new Date().toLocaleDateString()}`,
      margin,
      y + 3,
    );
    y += 8;
    drawTableHeader();
  };

  drawPageHeading();
  books.forEach((book, rowIndex) => {
    const values = [
      book.title,
      book.author,
      book.isbn || '—',
      book.category || '—',
      book.publisher || '—',
      book.publishedYear?.toString() || '—',
      book.boughtDate || '—',
      book.price == null ? '—' : priceFormat.format(book.price),
      String(book.quantity),
    ];
    const lines = values.map((value, index) =>
      pdf.splitTextToSize(value, columnWidths[index] - 3) as string[],
    );
    const rowHeight = Math.max(8, ...lines.map((cellLines) => cellLines.length * 3.5 + 3));

    if (y + rowHeight > pageHeight - margin) {
      pdf.addPage();
      y = margin;
      drawTableHeader();
    }

    pdf.setDrawColor(218, 223, 231);
    let x = margin;
    lines.forEach((cellLines, index) => {
      if (rowIndex % 2 === 1) {
        pdf.setFillColor(247, 249, 252);
        pdf.rect(x, y, columnWidths[index], rowHeight, 'F');
      }
      pdf.rect(x, y, columnWidths[index], rowHeight);
      pdf.text(cellLines, x + 1.5, y + 4.5);
      x += columnWidths[index];
    });
    y += rowHeight;
  });

  pdf.save('book-catalog.pdf');
}

export function BookExportButtons({ books }: { books: Book[] }) {
  const [format, setFormat] = useState<ExportFormat>('pdf');
  const [exporting, setExporting] = useState<ExportFormat | null>(null);
  const [error, setError] = useState('');

  const exportFile = async () => {
    setExporting(format);
    setError('');
    try {
      if (format === 'csv') downloadCsv(books);
      if (format === 'excel') await downloadExcel(books);
      if (format === 'pdf') await downloadPdf(books);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not export book data.');
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="phone-book-export">
      <div className="phone-book-export-controls" role="group" aria-label="Export book table">
        <label className="phone-book-export-format">
          Export as
          <select
            aria-label="Export format"
            value={format}
            disabled={exporting !== null}
            onChange={(event) => {
              const value = event.currentTarget.value;
              if (value === 'pdf' || value === 'excel' || value === 'csv') setFormat(value);
            }}
          >
            <option value="pdf">PDF</option>
            <option value="excel">Excel</option>
            <option value="csv">CSV</option>
          </select>
        </label>
        <button
          className="btn btn-secondary phone-book-export-button"
          type="button"
          aria-label={`Download ${format.toUpperCase()} of filtered books`}
          disabled={exporting !== null || books.length === 0}
          onClick={() => void exportFile()}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3v12m0 0 4-4m-4 4-4-4M5 17v3h14v-3" />
          </svg>
          {exporting ? `Preparing ${exporting.toUpperCase()}…` : 'Download'}
        </button>
      </div>
      {error && <p className="phone-book-export-error" role="alert">{error}</p>}
    </div>
  );
}
