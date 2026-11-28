'use client';

import { useState } from 'react';
import { PHONE_BOOK_GROUPS, type PhoneBookContact, type PhoneBookGroup } from '@app/types';

type ExportFormat = 'csv' | 'excel' | 'pdf';

function getGroupLabel(group: PhoneBookGroup) {
  return PHONE_BOOK_GROUPS.find((option) => option.value === group)?.label ?? 'Other';
}

function downloadFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvCell(value: string) {
  const safeValue = /^[\s]*[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safeValue.replaceAll('"', '""')}"`;
}

function downloadCsv(contacts: PhoneBookContact[]) {
  const rows = [
    ['Name', 'Phone', 'Group', 'Remark'],
    ...contacts.map((contact) => [
      contact.name,
      contact.phone,
      getGroupLabel(contact.group),
      contact.remark?.trim() ?? '',
    ]),
  ];
  const content = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
  downloadFile(
    new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8' }),
    'phone-book-contacts.csv',
  );
}

async function downloadExcel(contacts: PhoneBookContact[]) {
  const ExcelJS = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Gutema Wendimu Tokon';
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet('Phone book');
  worksheet.columns = [
    { header: 'Name', key: 'name', width: 32 },
    { header: 'Phone', key: 'phone', width: 22 },
    { header: 'Group', key: 'group', width: 20 },
    { header: 'Remark', key: 'remark', width: 50 },
  ];
  worksheet.addRows(
    contacts.map((contact) => ({
      name: contact.name,
      phone: contact.phone,
      group: getGroupLabel(contact.group),
      remark: contact.remark?.trim() ?? '',
    })),
  );
  worksheet.views = [{ state: 'frozen', ySplit: 1 }];
  worksheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: 4 },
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
    'phone-book-contacts.xlsx',
  );
}

async function downloadPdf(contacts: PhoneBookContact[]) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 14;
  const tableWidth = pageWidth - margin * 2;
  const columnWidths = [46, 42, 34, tableWidth - 122];
  const columnTitles = ['Name', 'Phone', 'Group', 'Remark'];
  let y = margin;

  const drawTableHeader = () => {
    pdf.setFillColor(211, 227, 253);
    pdf.setDrawColor(190, 204, 224);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    let x = margin;
    columnTitles.forEach((title, index) => {
      pdf.setFillColor(211, 227, 253);
      pdf.rect(x, y, columnWidths[index], 9, 'FD');
      pdf.setTextColor(23, 54, 93);
      pdf.text(title, x + 2, y + 6);
      x += columnWidths[index];
    });
    y += 9;
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(35, 42, 55);
  };

  const drawPageHeading = () => {
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(18);
    pdf.setTextColor(31, 57, 91);
    pdf.text('Phone book contacts', margin, y + 6);
    y += 11;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor(100, 108, 120);
    pdf.text(
      `${contacts.length} ${contacts.length === 1 ? 'contact' : 'contacts'} · Exported ${new Date().toLocaleDateString()}`,
      margin,
      y + 3,
    );
    y += 8;
    drawTableHeader();
  };

  drawPageHeading();
  contacts.forEach((contact, rowIndex) => {
    const values = [
      contact.name,
      contact.phone,
      getGroupLabel(contact.group),
      contact.remark?.trim() || '—',
    ];
    const lines = values.map((value, index) =>
      pdf.splitTextToSize(value, columnWidths[index] - 4) as string[],
    );
    const rowHeight = Math.max(9, ...lines.map((cellLines) => cellLines.length * 4.2 + 4));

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
      pdf.text(cellLines, x + 2, y + 5);
      x += columnWidths[index];
    });
    y += rowHeight;
  });

  pdf.save('phone-book-contacts.pdf');
}

export function PhoneBookExportButtons({ contacts }: { contacts: PhoneBookContact[] }) {
  const [format, setFormat] = useState<ExportFormat>('pdf');
  const [exporting, setExporting] = useState<ExportFormat | null>(null);
  const [error, setError] = useState('');

  const exportFile = async () => {
    setExporting(format);
    setError('');
    try {
      if (format === 'csv') downloadCsv(contacts);
      if (format === 'excel') await downloadExcel(contacts);
      if (format === 'pdf') await downloadPdf(contacts);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not export phone book contacts.');
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="phone-book-export">
      <div className="phone-book-export-controls" role="group" aria-label="Export phone book table">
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
          aria-label={`Download ${format.toUpperCase()} of filtered contacts`}
          disabled={exporting !== null || contacts.length === 0}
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
