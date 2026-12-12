"use client";

import { useState } from "react";

type ExportFormat = "csv" | "excel" | "pdf";

export type EdirExportRow = {
  edir: string;
  contribution: number;
  period: string;
  note: string;
};

function downloadFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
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

function downloadCsv(rows: EdirExportRow[]) {
  const content = [
    ["Edir", "Contribution", "Period", "Note"],
    ...rows.map((row) => [row.edir, row.contribution, row.period, row.note]),
  ]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n");
  downloadFile(
    new Blob(["\uFEFF", content], { type: "text/csv;charset=utf-8" }),
    "edir-contributions.csv",
  );
}

async function downloadExcel(rows: EdirExportRow[]) {
  const ExcelJS = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Gutema Wendimu Tokon";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Edir contributions");
  sheet.columns = [
    { header: "Edir", key: "edir", width: 28 },
    { header: "Contribution", key: "contribution", width: 18, style: { numFmt: '"ETB" #,##0.00' } },
    { header: "Period", key: "period", width: 20 },
    { header: "Note", key: "note", width: 48 },
  ];
  sheet.addRows(rows);
  sheet.getRow(1).font = { bold: true };

  const buffer = await workbook.xlsx.writeBuffer();
  downloadFile(
    new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    "edir-contributions.xlsx",
  );
}

async function downloadPdf(rows: EdirExportRow[]) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF();
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const left = 14;
  let y = 18;

  pdf.setFontSize(18);
  pdf.text("Edir contributions", left, y);
  y += 10;
  pdf.setFontSize(11);
  pdf.text(`Records: ${rows.length}`, left, y);
  y += 12;

  const columns = [
    { title: "Edir", x: left, width: 42 },
    { title: "Contribution", x: left + 42, width: 38 },
    { title: "Period", x: left + 80, width: 34 },
    { title: "Note", x: left + 114, width: pageWidth - left - 114 },
  ];

  const drawHeader = () => {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.text(columns[0].title, columns[0].x, y);
    pdf.text(columns[1].title, columns[1].x + columns[1].width, y, { align: "right" });
    pdf.text(columns[2].title, columns[2].x, y);
    pdf.text(columns[3].title, columns[3].x, y);
    y += 7;
    pdf.setFont("helvetica", "normal");
  };

  drawHeader();
  for (const row of rows) {
    const noteLines = pdf.splitTextToSize(row.note || "-", columns[3].width) as string[];
    const rowHeight = Math.max(7, noteLines.length * 4.5);
    if (y + rowHeight > pageHeight - 14) {
      pdf.addPage();
      y = 18;
      drawHeader();
    }
    pdf.text(row.edir, columns[0].x, y, { maxWidth: columns[0].width });
    pdf.text(`ETB ${row.contribution.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, columns[1].x + columns[1].width, y, { align: "right" });
    pdf.text(row.period, columns[2].x, y, { maxWidth: columns[2].width });
    pdf.text(noteLines, columns[3].x, y);
    y += rowHeight;
  }

  pdf.save("edir-contributions.pdf");
}

export function EdirExportButtons({ rows }: { rows: EdirExportRow[] }) {
  const [format, setFormat] = useState<ExportFormat>("pdf");
  const [exporting, setExporting] = useState<ExportFormat | null>(null);
  const [error, setError] = useState("");

  const exportFile = async () => {
    setExporting(format);
    setError("");
    try {
      if (format === "csv") downloadCsv(rows);
      if (format === "excel") await downloadExcel(rows);
      if (format === "pdf") await downloadPdf(rows);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not export Edir contributions.");
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="edir-export">
      <div className="edir-export-controls" role="group" aria-label="Export Edir contributions">
        <select
          aria-label="Export format"
          value={format}
          disabled={exporting !== null}
          onChange={(event) => {
            const value = event.currentTarget.value;
            if (value === "pdf" || value === "excel" || value === "csv") setFormat(value);
          }}
        >
          <option value="pdf">PDF</option>
          <option value="excel">Excel</option>
          <option value="csv">CSV</option>
        </select>
        <button
          className="btn btn-secondary"
          type="button"
          disabled={exporting !== null || rows.length === 0}
          onClick={() => void exportFile()}
        >
          {exporting ? `Preparing ${exporting.toUpperCase()}…` : "Download"}
        </button>
      </div>
      {error && <p className="edir-export-error" role="alert">{error}</p>}
    </div>
  );
}
