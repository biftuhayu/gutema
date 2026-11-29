'use client';

import { useState } from 'react';

export type ExportCell = string | number | boolean | null | undefined;

export type ExportSection = {
  title: string;
  columns: string[];
  rows: ExportCell[][];
};

type ExportFormat = 'csv' | 'excel' | 'pdf';

function safeText(value: ExportCell) {
  if (typeof value !== 'string') return value == null ? '' : String(value);
  const text = String(value);
  return /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
}

function csvCell(value: ExportCell) {
  return `"${safeText(value).replaceAll('"', '""')}"`;
}

function safeFileName(value: string) {
  const name = value
    .normalize('NFKD')
    .replace(/[^\w.-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  return name || 'dashboard-export';
}

function downloadFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadCsv(title: string, sections: ExportSection[]) {
  const rows: ExportCell[][] = [[title], [`Generated: ${new Date().toLocaleString()}`], []];
  for (const section of sections) {
    rows.push([section.title], section.columns, ...section.rows, []);
  }
  const content = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
  downloadFile(
    new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8' }),
    `${safeFileName(title)}.csv`,
  );
}

async function downloadExcel(title: string, sections: ExportSection[]) {
  const ExcelJS = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Gutema Dashboard';
  workbook.created = new Date();

  const usedNames = new Set<string>();
  for (const section of sections) {
    const baseName = section.title.replace(/(\[|\]|\*|\?|:|\/|\\)/g, ' ').trim().slice(0, 31) || 'Data';
    let name = baseName;
    let suffix = 2;
    while (usedNames.has(name.toLowerCase())) {
      const ending = ` ${suffix}`;
      name = `${baseName.slice(0, 31 - ending.length)}${ending}`;
      suffix += 1;
    }
    usedNames.add(name.toLowerCase());

    const sheet = workbook.addWorksheet(name);
    sheet.addRow([title]);
    sheet.getRow(1).font = { bold: true, size: 16, color: { argb: 'FF202435' } };
    sheet.addRow([`Generated: ${new Date().toLocaleString()}`]);
    sheet.addRow(section.columns);
    const header = sheet.getRow(3);
    header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3A6FA5' } };
    for (const row of section.rows) {
      sheet.addRow(row.map((value) => typeof value === 'string' ? safeText(value) : value ?? ''));
    }
    sheet.views = [{ state: 'frozen', ySplit: 3 }];
    if (section.columns.length > 0) {
      sheet.autoFilter = {
        from: { row: 3, column: 1 },
        to: { row: 3, column: section.columns.length },
      };
    }
    section.columns.forEach((column, index) => {
      const values = section.rows.map((row) => safeText(row[index]));
      const maxLength = values.reduce(
        (maximum, value) => Math.max(maximum, Math.min(value.length + 2, 42)),
        column.length + 2,
      );
      sheet.getColumn(index + 1).width = Math.min(42, Math.max(12, maxLength));
    });
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber > 3 && rowNumber % 2 === 0) {
        row.eachCell((cell) => {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF4F6F9' } };
        });
      }
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  downloadFile(
    new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    `${safeFileName(title)}.xlsx`,
  );
}

async function downloadPdf(title: string, sections: ExportSection[]) {
  const { jsPDF } = await import('jspdf');
  const columnCount = Math.max(1, ...sections.map((section) => section.columns.length));
  const pdf = new jsPDF({
    orientation: columnCount > 5 ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const left = 12;
  const right = pageWidth - 12;
  let y = 16;

  const drawPageHeading = () => {
    pdf.setFillColor(32, 36, 53);
    pdf.rect(0, 0, pageWidth, 27, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(16);
    pdf.text(title, left, 12);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.text(`Generated ${new Date().toLocaleString()}`, left, 20);
    pdf.setTextColor(32, 36, 53);
    y = 34;
  };
  const drawSectionHeader = (section: ExportSection, widths: number[]) => {
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    pdf.text(section.title, left, y);
    y += 6;
    pdf.setFillColor(58, 111, 165);
    pdf.setTextColor(255, 255, 255);
    pdf.rect(left, y - 4, right - left, 8, 'F');
    pdf.setFontSize(columnCount > 6 ? 7 : 8);
    let x = left;
    section.columns.forEach((column, index) => {
      const lines = pdf.splitTextToSize(column, widths[index] - 3);
      pdf.text(Array.isArray(lines) ? lines[0] ?? '' : lines, x + 1.5, y + 1);
      x += widths[index];
    });
    pdf.setTextColor(32, 36, 53);
    pdf.setFont('helvetica', 'normal');
    y += 7;
  };

  drawPageHeading();
  for (const section of sections) {
    const weights = section.columns.map((column) => Math.max(8, Math.min(20, column.length)));
    const weightTotal = weights.reduce((sum, weight) => sum + weight, 0) || 1;
    const tableWidth = right - left;
    const widths = weights.map((weight) => (weight / weightTotal) * tableWidth);
    if (y + 18 > pageHeight - 12) {
      pdf.addPage();
      drawPageHeading();
    }
    drawSectionHeader(section, widths);

    for (const [rowIndex, row] of section.rows.entries()) {
      const lines = section.columns.map((_, index) => {
        const content = safeText(row[index]);
        const wrapped = pdf.splitTextToSize(content, Math.max(4, widths[index] - 4));
        return Array.isArray(wrapped) ? wrapped : [wrapped];
      });
      const maxLinesPerPage = Math.max(1, Math.floor((pageHeight - 24) / 4));
      const longestCell = Math.max(1, ...lines.map((cellLines) => cellLines.length));
      let lineOffset = 0;
      while (lineOffset < longestCell) {
        if (y + 7 > pageHeight - 12) {
          pdf.addPage();
          drawPageHeading();
          drawSectionHeader(section, widths);
        }
        const availableLines = Math.max(1, Math.floor((pageHeight - 12 - y - 3) / 4));
        const lineCount = Math.min(maxLinesPerPage, availableLines, longestCell - lineOffset);
        const rowHeight = Math.max(7, lineCount * 4 + 3);
        if (rowIndex % 2 === 1) {
          pdf.setFillColor(244, 246, 249);
          pdf.rect(left, y - 4, tableWidth, rowHeight, 'F');
        }
        pdf.setDrawColor(225, 229, 236);
        pdf.line(left, y + rowHeight - 4, right, y + rowHeight - 4);
        pdf.setFontSize(columnCount > 6 ? 7 : 8);
        let x = left;
        lines.forEach((cellLines, index) => {
          const cellChunk = cellLines.slice(lineOffset, lineOffset + lineCount);
          if (cellChunk.length > 0) {
            pdf.text(cellChunk, x + 1.5, y, { maxWidth: widths[index] - 3 });
          }
          x += widths[index];
        });
        y += rowHeight;
        lineOffset += lineCount;
        if (lineOffset < longestCell) {
          pdf.addPage();
          drawPageHeading();
          drawSectionHeader(section, widths);
        }
      }
    }
    y += 8;
  }

  const pageCount = pdf.getNumberOfPages();
  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    pdf.setPage(pageNumber);
    pdf.setFontSize(8);
    pdf.setTextColor(110, 116, 128);
    pdf.text(`Page ${pageNumber} of ${pageCount}`, right, pageHeight - 6, { align: 'right' });
  }
  pdf.save(`${safeFileName(title)}.pdf`);
}

export function DataExportMenu({
  title,
  sections,
  className,
}: {
  title: string;
  sections: ExportSection[];
  className?: string;
}) {
  const [exporting, setExporting] = useState<ExportFormat | null>(null);
  const [error, setError] = useState('');
  const hasRows = sections.some((section) => section.rows.length > 0);

  async function exportData(format: ExportFormat) {
    setExporting(format);
    setError('');
    try {
      if (format === 'csv') downloadCsv(title, sections);
      if (format === 'excel') await downloadExcel(title, sections);
      if (format === 'pdf') await downloadPdf(title, sections);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not export this page.');
    } finally {
      setExporting(null);
    }
  }

  return (
    <div className={`data-export${className ? ` ${className}` : ''}`}>
      <details
        className="data-export-details"
        onMouseEnter={(event) => {
          event.currentTarget.open = true;
        }}
        onMouseLeave={(event) => {
          event.currentTarget.open = false;
        }}
      >
        <summary className="btn btn-secondary">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 3v11m0 0 4-4m-4 4-4-4M5 16v4h14v-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Export
          <span className="data-export-caret" aria-hidden="true">⌄</span>
        </summary>
        <div className="data-export-panel">
          <p>Download {title}</p>
          {([
            ['pdf', 'PDF'],
            ['excel', 'Excel'],
            ['csv', 'CSV'],
          ] as const).map(([format, label]) => (
            <button
              key={format}
              className={`data-export-option data-export-option-${format}`}
              type="button"
              disabled={!hasRows || exporting !== null}
              aria-busy={exporting === format}
              onClick={() => void exportData(format)}
            >
              <span className="data-export-file-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="M7 3.75h7l4 4v12.5H7zM14 3.75v4h4M10 12h5m-5 3.5h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <span className="data-export-option-label">{label}</span>
              <span className="data-export-option-action" aria-hidden="true">
                {exporting === format ? (
                  <span className="data-export-spinner" />
                ) : (
                  <svg viewBox="0 0 20 20" fill="none">
                    <path d="M10 3.5v9m0 0 3.5-3.5M10 12.5 6.5 9M4.5 14.5v2h11v-2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
            </button>
          ))}
          {!hasRows && <p className="data-export-hint">There is no data to export yet.</p>}
          {error && <p className="error" role="alert">{error}</p>}
        </div>
      </details>
    </div>
  );
}
