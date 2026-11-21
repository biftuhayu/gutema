'use client';

import { useState } from 'react';
import type { Transaction } from '@/lib/types';

type ExportFormat = 'csv' | 'excel' | 'pdf';

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value);
}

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

function downloadCsv(incomes: Transaction[], total: number) {
  const categories = getCategories(incomes);
  const rows = [
    ['Income report'],
    ['Total income', total],
    ['Transactions', incomes.length],
    [],
    ['Category summary'],
    ['Category', 'Total income', 'Share'],
    ...categories.map(({ category, amount }) => [
      category,
      amount,
      total ? amount / total : 0,
    ]),
    [],
    ['Income transactions'],
    ['Date', 'Category', 'Amount', 'Tour', 'Description'],
    ...incomes.map((income) => [
      income.date,
      income.category,
      Number(income.amount),
      income.tour?.name ?? '',
      income.description ?? '',
    ]),
  ];
  const content = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
  downloadFile(
    new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8' }),
    'income-report.csv',
  );
}

function getCategories(incomes: Transaction[]) {
  const totals = new Map<string, number>();
  for (const income of incomes) {
    totals.set(
      income.category,
      (totals.get(income.category) ?? 0) + Number(income.amount),
    );
  }
  return [...totals.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);
}

async function downloadExcel(incomes: Transaction[], total: number) {
  const ExcelJS = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Gutema Wendimu Tokon';
  workbook.created = new Date();

  const summary = workbook.addWorksheet('Summary');
  summary.addRows([
    ['Income report'],
    ['Total income', total],
    ['Transactions', incomes.length],
    [],
    ['Category', 'Total income', 'Share'],
    ...getCategories(incomes).map(({ category, amount }) => [
      category,
      amount,
      total ? amount / total : 0,
    ]),
  ]);
  summary.getColumn(1).width = 28;
  summary.getColumn(2).width = 20;
  summary.getColumn(3).width = 14;
  summary.getCell('B2').numFmt = '$#,##0.00';
  summary.getRow(5).font = { bold: true };
  for (let rowNumber = 6; rowNumber <= summary.rowCount; rowNumber += 1) {
    const row = summary.getRow(rowNumber);
    row.getCell(2).numFmt = '$#,##0.00';
    row.getCell(3).numFmt = '0.0%';
  }

  const records = workbook.addWorksheet('Income transactions');
  records.columns = [
    { header: 'Date', key: 'date', width: 16 },
    { header: 'Category', key: 'category', width: 28 },
    { header: 'Amount', key: 'amount', width: 18, style: { numFmt: '$#,##0.00' } },
    { header: 'Tour', key: 'tour', width: 28 },
    { header: 'Description', key: 'description', width: 48 },
  ];
  records.addRows(
    incomes.map((income) => ({
      date: income.date,
      category: income.category,
      amount: Number(income.amount),
      tour: income.tour?.name ?? '',
      description: income.description ?? '',
    })),
  );
  records.getRow(1).font = { bold: true };

  const buffer = await workbook.xlsx.writeBuffer();
  downloadFile(
    new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    'income-report.xlsx',
  );
}

function downloadPdf(incomes: Transaction[], total: number) {
  return import('jspdf').then(({ jsPDF }) => {
    const pdf = new jsPDF();
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const left = 14;
    const right = pageWidth - 14;
    let y = 18;

    const ensureSpace = (height: number) => {
      if (y + height > pageHeight - 14) {
        pdf.addPage();
        y = 18;
      }
    };

    pdf.setFontSize(18);
    pdf.text('Income report', left, y);
    y += 10;
    pdf.setFontSize(11);
    pdf.text(`Total income: ${formatCurrency(total)}`, left, y);
    y += 7;
    pdf.text(`Transactions: ${incomes.length}`, left, y);
    y += 12;

    pdf.setFontSize(13);
    pdf.text('Income by category', left, y);
    y += 8;
    pdf.setFontSize(10);
    for (const { category, amount } of getCategories(incomes)) {
      ensureSpace(7);
      pdf.text(category, left, y, { maxWidth: pageWidth * 0.48 });
      pdf.text(formatCurrency(amount), right, y, { align: 'right' });
      y += 7;
    }

    y += 5;
    ensureSpace(14);
    pdf.setFontSize(13);
    pdf.text('Income transactions', left, y);
    y += 8;
    pdf.setFontSize(9);

    const columns = [
      { title: 'Date', x: left, width: 23 },
      { title: 'Category', x: left + 26, width: 38 },
      { title: 'Amount', x: left + 67, width: 28 },
      { title: 'Tour', x: left + 98, width: 30 },
      { title: 'Description', x: left + 131, width: right - (left + 131) },
    ];
    const drawTableHeader = () => {
      pdf.setFont('helvetica', 'bold');
      pdf.text(columns[0].title, columns[0].x, y);
      pdf.text(columns[1].title, columns[1].x, y);
      pdf.text(columns[2].title, columns[2].x + columns[2].width, y, { align: 'right' });
      pdf.text(columns[3].title, columns[3].x, y);
      pdf.text(columns[4].title, columns[4].x, y);
      y += 6;
      pdf.setFont('helvetica', 'normal');
    };
    drawTableHeader();

    for (const income of incomes) {
      const descriptionLines = pdf.splitTextToSize(
        income.description ?? '',
        columns[4].width,
      ) as string[];
      const rowHeight = Math.max(6, descriptionLines.length * 4.5);
      if (y + rowHeight > pageHeight - 14) {
        pdf.addPage();
        y = 18;
        drawTableHeader();
      }
      pdf.text(income.date, columns[0].x, y);
      pdf.text(income.category, columns[1].x, y, {
        maxWidth: columns[1].width,
      });
      pdf.text(formatCurrency(Number(income.amount)), columns[2].x + columns[2].width, y, {
        align: 'right',
      });
      pdf.text(income.tour?.name ?? '', columns[3].x, y, {
        maxWidth: columns[3].width,
      });
      if (descriptionLines.length) {
        pdf.text(descriptionLines, columns[4].x, y);
      }
      y += rowHeight;
    }

    pdf.save('income-report.pdf');
  });
}

export function IncomeExportButtons({ incomes }: { incomes: Transaction[] }) {
  const [format, setFormat] = useState<ExportFormat>('pdf');
  const [exporting, setExporting] = useState<ExportFormat | null>(null);
  const [error, setError] = useState('');
  const total = incomes.reduce((sum, income) => sum + Number(income.amount), 0);

  const exportFile = async (format: ExportFormat) => {
    setExporting(format);
    setError('');
    try {
      if (format === 'csv') downloadCsv(incomes, total);
      if (format === 'excel') await downloadExcel(incomes, total);
      if (format === 'pdf') await downloadPdf(incomes, total);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not export income data.');
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="income-export">
      <div className="income-export-actions" aria-label="Download income report">
        <select
          className="income-export-format"
          aria-label="Export format"
          value={format}
          disabled={exporting !== null}
          onChange={(event) => {
            const value = event.target.value;
            if (value === 'pdf' || value === 'excel' || value === 'csv') {
              setFormat(value);
            }
          }}
        >
          <option value="pdf">PDF</option>
          <option value="excel">Excel</option>
          <option value="csv">CSV</option>
        </select>
        <button
          className="btn btn-secondary"
          type="button"
          disabled={exporting !== null}
          onClick={() => void exportFile(format)}
        >
          {exporting ? `Preparing ${exporting.toUpperCase()}…` : 'Download'}
        </button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
