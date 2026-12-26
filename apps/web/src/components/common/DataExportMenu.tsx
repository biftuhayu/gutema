'use client';

import { useRef, useState } from 'react';

export type ExportCell = string | number | boolean | null | undefined;

export type ExportSection = {
  title: string;
  columns: string[];
  rows: ExportCell[][];
};

type ExportFormat = 'csv' | 'excel' | 'pdf';
export type ExportLayout = 'table' | 'cards';
export type ExportCardStyle = {
  accent: string;
  tint: string;
};

function safeText(value: ExportCell) {
  if (typeof value !== 'string') return value == null ? '' : String(value);
  const text = String(value);
  return /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
}

function formattedNumberText(value: ExportCell) {
  if (typeof value !== 'number' && typeof value !== 'string') return safeText(value);
  const text = safeText(value).trim();
  if (!/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(text)) return text;
  const number = Number(text);
  return Number.isFinite(number)
    ? number.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : text;
}

function csvCell(value: ExportCell) {
  return `"${formattedNumberText(value).replaceAll('"', '""')}"`;
}

function safeFileName(value: string) {
  const name = value
    .normalize('NFKD')
    .replace(/[^\w.-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  return name || 'dashboard-export';
}

function hexToRgb(value: string): [number, number, number] {
  const hex = value.replace('#', '');
  const normalized = hex.length === 3
    ? hex.split('').map((part) => `${part}${part}`).join('')
    : hex;
  return [
    Number.parseInt(normalized.slice(0, 2), 16),
    Number.parseInt(normalized.slice(2, 4), 16),
    Number.parseInt(normalized.slice(4, 6), 16),
  ];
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

async function downloadExcel(
  title: string,
  sections: ExportSection[],
  layout: ExportLayout,
  cardStyles: ExportCardStyle[],
) {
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
    if (layout === 'cards') {
      sheet.columns = Array.from({ length: 8 }, () => ({ width: 12 }));
      sheet.addRow([title]);
      sheet.getRow(1).font = { bold: true, size: 16, color: { argb: 'FF202435' } };
      sheet.mergeCells(1, 1, 1, 8);
      sheet.addRow([`Generated: ${new Date().toLocaleString()}`]);
      sheet.mergeCells(2, 1, 2, 8);

      for (let index = 0; index < section.rows.length; index += 1) {
        const row = section.rows[index];
        const cardStyle = cardStyles[index];
        const cardIndex = index % 4;
        const cardRow = 4 + Math.floor(index / 4) * 5;
        const startColumn = cardIndex * 2 + 1;
        const endColumn = startColumn + 1;
        sheet.mergeCells(cardRow, startColumn, cardRow + 2, endColumn);
        const cardCell = sheet.getCell(cardRow, startColumn);
        cardCell.value = `${cardStyle ? '● ' : ''}${safeText(row[0])}\n\n${formattedNumberText(row[1])}`;
        cardCell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
        cardCell.font = { size: 12, bold: true, color: { argb: 'FF202435' } };
        cardCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: cardStyle ? `FF${cardStyle.tint.replace('#', '')}` : 'FFF7F8FA' } };
        cardCell.border = {
          top: { style: 'medium', color: { argb: cardStyle ? `FF${cardStyle.accent.replace('#', '')}` : 'FF98A2B3' } },
          left: { style: 'thin', color: { argb: 'FF98A2B3' } },
          bottom: { style: 'medium', color: { argb: cardStyle ? `FF${cardStyle.accent.replace('#', '')}` : 'FF98A2B3' } },
          right: { style: 'thin', color: { argb: 'FF98A2B3' } },
        };
        sheet.getRow(cardRow).height = 22;
        sheet.getRow(cardRow + 1).height = 22;
        sheet.getRow(cardRow + 2).height = 22;
      }
      continue;
    }
    sheet.addRow([title]);
    sheet.getRow(1).font = { bold: true, size: 16, color: { argb: 'FF202435' } };
    sheet.addRow([`Generated: ${new Date().toLocaleString()}`]);
    sheet.addRow(section.columns);
    const header = sheet.getRow(3);
    header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3A6FA5' } };
    header.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin', color: { argb: 'FF9AA4B2' } },
        left: { style: 'thin', color: { argb: 'FF9AA4B2' } },
        bottom: { style: 'thin', color: { argb: 'FF9AA4B2' } },
        right: { style: 'thin', color: { argb: 'FF9AA4B2' } },
      };
    });
    for (const row of section.rows) {
      const exportRow = sheet.addRow(row.map((value) => typeof value === 'number'
        ? value
        : typeof value === 'string' && /^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(value.trim())
          ? Number(value)
          : safeText(value)));
      exportRow.eachCell((cell) => {
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFD7DCE4' } },
          left: { style: 'thin', color: { argb: 'FFD7DCE4' } },
          bottom: { style: 'thin', color: { argb: 'FFD7DCE4' } },
          right: { style: 'thin', color: { argb: 'FFD7DCE4' } },
        };
        if (typeof cell.value === 'number') {
          cell.numFmt = '#,##0.00';
        }
      });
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

async function downloadPdf(
  title: string,
  sections: ExportSection[],
  layout: ExportLayout,
  cardStyles: ExportCardStyle[],
) {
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
    pdf.setDrawColor(225, 229, 236);
    x = left;
    pdf.line(left, y - 4, right, y - 4);
    pdf.line(left, y + 4, right, y + 4);
    section.columns.forEach((_, index) => {
      pdf.line(x, y - 4, x, y + 4);
      x += widths[index];
    });
    pdf.line(right, y - 4, right, y + 4);
    pdf.setTextColor(32, 36, 53);
    pdf.setFont('helvetica', 'normal');
    y += 7;
  };

  drawPageHeading();
  for (const section of sections) {
    if (layout === 'cards') {
      const cardGap = 5;
      const cardWidth = (right - left - cardGap * 3) / 4;
      const cardHeight = 34;
      section.rows.forEach((row, index) => {
        const position = index % 4;
        const cardRow = Math.floor(index / 4);
        const cardStyle = cardStyles[index];
        const cardTop = y + cardRow * (cardHeight + cardGap);
        if (cardTop + cardHeight > pageHeight - 12) {
          pdf.addPage();
          drawPageHeading();
        }
        const cardLeft = left + position * (cardWidth + cardGap);
        const cardTopOnPage = cardTop > pageHeight - 12 ? y : cardTop;
        const tint = cardStyle ? hexToRgb(cardStyle.tint) : [247, 248, 250];
        const accent = cardStyle ? hexToRgb(cardStyle.accent) : [152, 162, 179];
        pdf.setFillColor(tint[0], tint[1], tint[2]);
        pdf.setDrawColor(accent[0], accent[1], accent[2]);
        pdf.roundedRect(cardLeft, cardTopOnPage, cardWidth, cardHeight, 3, 3, 'FD');
        pdf.setFillColor(accent[0], accent[1], accent[2]);
        pdf.rect(cardLeft + 2, cardTopOnPage + 2, cardWidth - 4, 2.2, 'F');
        pdf.setLineWidth(.55);
        pdf.line(cardLeft + 4, cardTopOnPage + cardHeight - 4, cardLeft + cardWidth - 4, cardTopOnPage + cardHeight - 4);
        pdf.setTextColor(32, 36, 53);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(columnCount > 6 ? 7 : 8);
        const labelLines = pdf.splitTextToSize(safeText(row[0]), cardWidth - 8);
        if (cardStyle) {
          pdf.setFillColor(accent[0], accent[1], accent[2]);
          pdf.circle(cardLeft + 5, cardTopOnPage + 7, 1.1, 'F');
        }
        pdf.text(Array.isArray(labelLines) ? labelLines : [labelLines], cardLeft + (cardStyle ? 8 : 4), cardTopOnPage + 8, { maxWidth: cardWidth - (cardStyle ? 12 : 8) });
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(12);
        pdf.text(formattedNumberText(row[1]), cardLeft + 4, cardTopOnPage + 25, { maxWidth: cardWidth - 8 });
      });
      y += (Math.ceil(section.rows.length / 4) * (cardHeight + cardGap)) + 8;
      continue;
    }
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
        const content = section.columns[index]?.trim().toLowerCase() === 'created'
          ? safeText(row[index]).replace(/Z$/i, '')
          : safeText(row[index]);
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
        pdf.line(left, y - 4, left, y + rowHeight - 4);
        pdf.line(right, y - 4, right, y + rowHeight - 4);
        pdf.setFontSize(columnCount > 6 ? 7 : 8);
        let x = left;
        lines.forEach((cellLines, index) => {
          const cellChunk = cellLines.slice(lineOffset, lineOffset + lineCount)
            .map((line) => formattedNumberText(line));
          if (cellChunk.length > 0) {
            pdf.text(cellChunk, x + 1.5, y, { maxWidth: widths[index] - 3 });
          }
          pdf.line(x, y - 4, x, y + rowHeight - 4);
          x += widths[index];
        });
        pdf.line(right, y - 4, right, y + rowHeight - 4);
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
  downloadFile(pdf.output('blob'), `${safeFileName(title)}.pdf`);
}

async function downloadVisualPdf(title: string, targetSelector: string) {
  const target = document.querySelector<HTMLElement>(targetSelector);
  if (!target) throw new Error('Could not find the page content to export.');

  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas-pro'),
    import('jspdf'),
  ]);
  let clonedCardBounds: Array<{ top: number; bottom: number }> = [];
  let clonedTargetWidth = 0;
  const captured = await html2canvas(target, {
    backgroundColor: '#ffffff',
    logging: false,
    scale: Math.min(2, window.devicePixelRatio || 1),
    useCORS: true,
    onclone: (documentClone) => {
      documentClone.querySelectorAll<HTMLElement>('.data-export').forEach((element) => {
        element.style.setProperty('display', 'none', 'important');
      });
      const clonedTarget = documentClone.querySelector<HTMLElement>(targetSelector);
      if (!clonedTarget) return;
      const preserveLayoutStyles =
        targetSelector === '#asset-overview-page' ||
        targetSelector === '#users-page-panel';
      if (documentClone.documentElement) {
        documentClone.documentElement.style.backgroundColor = '#ffffff';
        documentClone.documentElement.style.color = '#303741';
      }
      if (documentClone.body) {
        documentClone.body.style.backgroundColor = '#ffffff';
        documentClone.body.style.color = '#303741';
      }
      clonedTarget.style.width = '1400px';
      clonedTarget.style.maxWidth = '1400px';
      clonedTarget.style.margin = '0';

      const originalElements = [target, ...Array.from(target.querySelectorAll<HTMLElement>('*'))];
      const clonedElements = [clonedTarget, ...Array.from(clonedTarget.querySelectorAll<HTMLElement>('*'))];
      const unsupportedColorFunction =
        /(?:^|[^a-z-])(color-mix|color|lab|lch|oklab|oklch|light-dark)\(/i;
      if (!preserveLayoutStyles) {
        originalElements.forEach((originalElement, index) => {
          const clonedElement = clonedElements[index];
          if (!clonedElement || !('style' in clonedElement)) return;
          const computed = window.getComputedStyle(originalElement);
          clonedElement.style.cssText = '';
          for (let propertyIndex = 0; propertyIndex < computed.length; propertyIndex += 1) {
            const property = computed[propertyIndex];
            const value = computed.getPropertyValue(property);
            if (!property || !value) continue;
            if (unsupportedColorFunction.test(value)) {
              if (property.includes('background')) clonedElement.style.setProperty(property, '#ffffff');
              else if (property.includes('border') || property.includes('outline')) clonedElement.style.setProperty(property, '#d1d5db');
              else if (property === 'box-shadow') clonedElement.style.setProperty(property, 'none');
              else if (property.includes('color')) clonedElement.style.setProperty(property, '#303741');
              continue;
            }
            clonedElement.style.setProperty(property, value);
          }
        });
      }
      documentClone.querySelectorAll<HTMLElement>('*').forEach((element) => {
        if (!element.style?.length) return;
        for (let index = element.style.length - 1; index >= 0; index -= 1) {
          const property = element.style[index];
          const value = element.style.getPropertyValue(property);
          if (!/(color-mix|(?:^|[^a-z-])(?:color|lab|lch|oklab|oklch|light-dark)\(|oklab)/i.test(value)) continue;
          if (property.includes('background')) element.style.setProperty(property, '#ffffff');
          else if (property.includes('border') || property.includes('outline')) element.style.setProperty(property, '#d1d5db');
          else if (property === 'box-shadow') element.style.setProperty(property, 'none');
          else if (property.includes('color')) element.style.setProperty(property, '#303741');
          else element.style.removeProperty(property);
        }
      });
      if (!preserveLayoutStyles) {
        documentClone.querySelectorAll('style, link[rel="stylesheet"]').forEach((stylesheet) => stylesheet.remove());
      }
      const cards = clonedTarget.querySelectorAll<HTMLElement>('.stat, .resource-comparison-card');
      cards.forEach((card) => {
        card.style.backgroundColor = '#f5f6f8';
        card.style.backgroundImage = 'none';
      });
      const accentCards = clonedTarget.querySelectorAll<HTMLElement>('.resource-comparison-card');
      accentCards.forEach((card, index) => {
        const accents = ['#3b82f6', '#10b981', '#ef4444', '#8b5cf6'];
        card.style.borderTop = `4px solid ${accents[index % accents.length]}`;
      });
      clonedTarget.querySelectorAll<HTMLElement>('.resource-comparison-cards').forEach((grid) => {
        grid.style.display = 'grid';
        grid.style.gridTemplateColumns = 'repeat(3, minmax(0, 1fr))';
        grid.style.alignItems = 'stretch';
        grid.style.gap = '12px';
      });
      clonedTarget.querySelectorAll<HTMLElement>('.resource-comparison-card').forEach((card) => {
        card.style.height = 'auto';
        card.style.minHeight = '100%';
        card.style.overflow = 'visible';
      });
      clonedTarget.querySelectorAll<HTMLElement>('.resource-comparison-card-heading > div').forEach((heading) => {
        heading.style.minWidth = '0';
        heading.style.flex = '1 1 auto';
      });
      clonedTarget.querySelectorAll<HTMLElement>('.resource-comparison-card-heading h4').forEach((heading) => {
        heading.style.maxWidth = 'none';
        heading.style.overflow = 'visible';
        heading.style.textOverflow = 'clip';
        heading.style.whiteSpace = 'normal';
        heading.style.overflowWrap = 'anywhere';
      });
      clonedTarget.querySelectorAll<HTMLElement>('.resource-comparison-charts').forEach((grid) => {
        grid.style.display = 'grid';
        grid.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
        grid.style.alignItems = 'stretch';
        grid.style.gap = '12px';
      });
      clonedTarget.querySelectorAll<HTMLElement>('.resource-comparison-charts .resource-analysis-chart').forEach((chart) => {
        chart.style.height = 'auto';
        chart.style.minHeight = '100%';
        chart.style.overflow = 'visible';
      });
      clonedTarget.querySelectorAll<HTMLElement>('.resource-analysis-bar-label').forEach((label) => {
        label.style.overflow = 'visible';
        label.style.textOverflow = 'clip';
        label.style.whiteSpace = 'normal';
      });
      clonedTarget.querySelectorAll<HTMLElement>('.asanti-table').forEach((table) => {
        table.style.minWidth = '0';
        table.style.width = '100%';
      });
      clonedTarget.querySelectorAll<HTMLElement>('table').forEach((table) => {
        table.style.tableLayout = 'fixed';
        table.style.width = '100%';
      });
      const cloneRect = clonedTarget.getBoundingClientRect();
      clonedTargetWidth = cloneRect.width;
      clonedCardBounds = Array.from(clonedTarget.querySelectorAll<HTMLElement>(
        '.stat, .resource-comparison-insight, .resource-comparison-card, .resource-comparison-charts .resource-analysis-chart, .resource-location-card, .asanti-table, table',
      )).map((card) => {
        const rect = card.getBoundingClientRect();
        return {
          top: Math.max(0, rect.top - cloneRect.top),
          bottom: Math.max(0, rect.bottom - cloneRect.top),
        };
      }).filter((bounds) => bounds.bottom > bounds.top);
    },
  });

  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 10;
  const contentWidth = pageWidth - margin * 2;
  const contentHeight = pageHeight - margin * 2;
  const pixelsPerPageHeight = captured.width * contentHeight / contentWidth;
  const sliceHeight = Math.max(1, Math.floor(pixelsPerPageHeight));
  const captureScale = captured.width / Math.max(1, clonedTargetWidth);
  const cardBounds = clonedCardBounds.map((bounds) => ({
    top: bounds.top * captureScale,
    bottom: bounds.bottom * captureScale,
  }));

  for (let sourceY = 0, pageIndex = 0; sourceY < captured.height; pageIndex += 1) {
    if (pageIndex > 0) pdf.addPage();
    const nominalEnd = Math.min(sourceY + sliceHeight, captured.height);
    let pageEnd = nominalEnd;

    const crossingCards = cardBounds
      .filter((bounds) => bounds.top < nominalEnd && bounds.bottom > nominalEnd)
      .sort((a, b) => a.top - b.top);

    if (crossingCards.length > 0) {
      const firstCard = crossingCards[0];
      if (firstCard.top > sourceY) pageEnd = firstCard.top;
      else pageEnd = Math.min(captured.height, firstCard.bottom);
    }

    const height = Math.max(1, Math.min(pageEnd - sourceY, captured.height - sourceY));
    const slice = document.createElement('canvas');
    slice.width = captured.width;
    slice.height = height;
    const context = slice.getContext('2d');
    if (!context) throw new Error('Could not prepare the page export.');
    context.drawImage(captured, 0, sourceY, captured.width, height, 0, 0, captured.width, height);
    const renderedHeight = height * contentWidth / captured.width;
    const fitScale = Math.min(contentWidth / contentWidth, contentHeight / renderedHeight);
    const renderedWidth = contentWidth * fitScale;
    const fittedHeight = renderedHeight * fitScale;
    pdf.addImage(
      slice.toDataURL('image/jpeg', 0.92),
      'JPEG',
      margin + (contentWidth - renderedWidth) / 2,
      margin,
      renderedWidth,
      fittedHeight,
    );
    sourceY += height;
  }

  downloadFile(pdf.output('blob'), `${safeFileName(title)}.pdf`);
}

export function DataExportMenu({
  title,
  sections,
  className,
  layout = 'table',
  cardStyles = [],
  visualTarget,
}: {
  title: string;
  sections: ExportSection[];
  className?: string;
  layout?: ExportLayout;
  cardStyles?: ExportCardStyle[];
  visualTarget?: string;
}) {
  const [exporting, setExporting] = useState<ExportFormat | null>(null);
  const [error, setError] = useState('');
  const closeTimer = useRef<number | null>(null);
  const hasRows = sections.some((section) => section.rows.length > 0);

  async function exportData(format: ExportFormat) {
    const pageUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    const scrollPosition = { x: window.scrollX, y: window.scrollY };
    setExporting(format);
    setError('');
    try {
      if (format === 'csv') downloadCsv(title, sections);
      if (format === 'excel') await downloadExcel(title, sections, layout, cardStyles);
      if (format === 'pdf') {
        if (visualTarget) await downloadVisualPdf(title, visualTarget);
        else await downloadPdf(title, sections, layout, cardStyles);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not export this page.');
    } finally {
      setExporting(null);
      const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (currentUrl === pageUrl) {
        window.requestAnimationFrame(() => window.scrollTo(scrollPosition.x, scrollPosition.y));
      }
    }
  }

  return (
    <div className={`data-export${className ? ` ${className}` : ''}`}>
      <details
        className="data-export-details"
        onMouseEnter={() => {
          if (closeTimer.current !== null) {
            window.clearTimeout(closeTimer.current);
            closeTimer.current = null;
          }
        }}
        onToggle={(event) => {
          if (!event.currentTarget.open) return;
          document.querySelectorAll<HTMLDetailsElement>('details.data-export-details[open]').forEach((details) => {
            if (details !== event.currentTarget) details.open = false;
          });
        }}
        onMouseLeave={(event) => {
          if (exporting !== null) return;
          const details = event.currentTarget;
          closeTimer.current = window.setTimeout(() => {
            details.open = false;
            closeTimer.current = null;
          }, 250);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') event.currentTarget.open = false;
        }}
      >
        <summary className="btn btn-secondary">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 3v11m0 0 4-4m-4 4-4-4M5 16v4h14v-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Export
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
