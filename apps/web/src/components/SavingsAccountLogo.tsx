"use client";

import { useEffect, useState } from "react";
import type { SavingsLogoFit, SavingsLogoScale } from "@/lib/types";

export function SavingsAccountLogo({
  accountId,
  name,
  hasLogo,
  fit = "contain",
  scale = "normal",
  size = "normal",
}: {
  accountId?: number;
  name: string;
  hasLogo: boolean;
  fit?: SavingsLogoFit;
  scale?: SavingsLogoScale;
  size?: "small" | "normal";
}) {
  const [failed, setFailed] = useState(false);
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const frameSize = size === "small" ? "size-8" : "size-11";

  useEffect(() => {
    setFailed(false);
  }, [accountId, hasLogo]);

  if (!accountId || !hasLogo || failed) {
    return (
      <span
        className={`flex ${frameSize} shrink-0 items-center justify-center rounded-lg border border-[var(--line)] bg-[color-mix(in_srgb,var(--primary)_7%,var(--surface))] text-xs font-semibold text-[var(--primary)]`}
        aria-label={`${name} logo`}
      >
        {initials}
      </span>
    );
  }

  const scaleFactor = { small: 0.75, normal: 1, large: 1.25 }[scale];
  return (
    <span className={`flex ${frameSize} shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--line)] bg-white`}>
      <img
        className="h-full w-full p-1"
        style={{ objectFit: fit, transform: `scale(${scaleFactor})` }}
        src={`/dashboard/finance/savings/${accountId}/logo`}
        alt={`${name} logo`}
        onError={() => setFailed(true)}
      />
    </span>
  );
}
