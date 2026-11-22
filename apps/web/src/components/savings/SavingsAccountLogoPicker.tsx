"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { SavingsAccountLogo } from "@/components/savings/SavingsAccountLogo";
import type { SavingsLogoFit, SavingsLogoScale } from "@app/types";

export function SavingsAccountLogoPicker({
  accountId,
  name,
  hasLogo,
  label,
  initialFit,
  initialScale,
}: {
  accountId?: number;
  name: string;
  hasLogo: boolean;
  label: string;
  initialFit: SavingsLogoFit;
  initialScale: SavingsLogoScale;
}) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [fit, setFit] = useState(initialFit);
  const [scale, setScale] = useState(initialScale);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl("");
      return;
    }

    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setSelectedFile(event.currentTarget.files?.[0] ?? null);
  }

  return (
    <div className="add-account-logo-picker">
      {previewUrl ? (
        <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--line)] bg-white">
          <img
            className="h-full w-full p-1"
            style={{
              objectFit: fit,
              transform: `scale(${{ small: 0.75, normal: 1, large: 1.25 }[scale]})`,
            }}
            src={previewUrl}
            alt={`${name} logo preview`}
          />
        </span>
      ) : (
        <SavingsAccountLogo
          accountId={accountId}
          name={name}
          hasLogo={hasLogo}
          fit={fit}
          scale={scale}
        />
      )}
      <div className="add-account-logo-controls">
        <label className="grid gap-1.5 text-sm font-medium add-account-logo-file">
          {label}
          <input
            className="min-h-10 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] file:mr-3 file:rounded-md file:border-0 file:bg-[color-mix(in_srgb,var(--primary)_10%,var(--surface))] file:px-3 file:py-1 file:text-sm file:font-medium file:text-[var(--primary)]"
            name="logo"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/x-icon,image/vnd.microsoft.icon,.ico"
            onChange={handleChange}
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Logo fit
          <select
            className="min-h-10 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
            name="logoFit"
            value={fit}
            onChange={(event) => setFit(event.currentTarget.value as SavingsLogoFit)}
          >
            <option value="contain">Fit inside</option>
            <option value="cover">Crop to fill</option>
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Logo size
          <select
            className="min-h-10 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
            name="logoScale"
            value={scale}
            onChange={(event) => setScale(event.currentTarget.value as SavingsLogoScale)}
          >
            <option value="small">Small</option>
            <option value="normal">Normal</option>
            <option value="large">Large</option>
          </select>
        </label>
        <p className="add-account-logo-help text-xs font-normal text-[var(--muted)]">
          JPEG, PNG, WebP, or ICO; maximum 2 MB.{" "}
          {accountId ? "Leave the file empty to keep the current logo." : ""}
        </p>
      </div>
    </div>
  );
}
