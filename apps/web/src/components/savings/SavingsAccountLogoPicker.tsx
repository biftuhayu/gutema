"use client";

import { useState } from "react";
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
  const [fit, setFit] = useState(initialFit);
  const [scale, setScale] = useState(initialScale);

  return (
    <div className="add-account-logo-picker">
      <div className="add-account-logo-controls">
        <label className="grid gap-1.5 text-sm font-medium add-account-logo-file">
          {label}
          <input
            className="min-h-10 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] file:mr-3 file:rounded-md file:border-0 file:bg-[color-mix(in_srgb,var(--primary)_10%,var(--surface))] file:px-3 file:py-1 file:text-sm file:font-medium file:text-[var(--primary)]"
            name="logo"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/x-icon,image/vnd.microsoft.icon,.ico"
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium add-account-logo-fit">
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
        <label className="grid gap-1.5 text-sm font-medium add-account-logo-size">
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
      </div>
    </div>
  );
}
