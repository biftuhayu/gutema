'use client';

export type ExportFormat = 'csv' | 'excel' | 'pdf';

export function ExportFormatControl({
  format,
  onFormatChange,
  onDownload,
  disabled,
  exporting = false,
  ariaLabel,
}: {
  format: ExportFormat;
  onFormatChange: (format: ExportFormat) => void;
  onDownload: () => void;
  disabled: boolean;
  exporting?: boolean;
  ariaLabel: string;
}) {
  return (
    <div className="export-format-controls" role="group" aria-label={ariaLabel}>
      <label className="export-format-label">
        <span>Export as</span>
        <span className="export-format-select-wrap">
          <select
            className="export-format-select"
            aria-label="Export format"
            value={format}
            disabled={disabled}
            onChange={(event) => {
              const value = event.currentTarget.value;
              if (value === 'pdf' || value === 'excel' || value === 'csv') onFormatChange(value);
            }}
          >
            <option value="pdf">PDF</option>
            <option value="excel">Excel</option>
            <option value="csv">CSV</option>
          </select>
        </span>
      </label>
      <button
        className="btn btn-secondary export-format-download"
        type="button"
        aria-busy={exporting}
        disabled={disabled}
        onClick={onDownload}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3v12m0 0 4-4m-4 4-4-4M5 17v3h14v-3" />
        </svg>
        {exporting ? `Preparing ${format.toUpperCase()}…` : 'Download'}
      </button>
    </div>
  );
}
