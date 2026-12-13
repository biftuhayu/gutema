import type { DebtSource } from "@app/types";

export const debtSources: { id: DebtSource; label: string }[] = [
  { id: "wallet", label: "From Wallet" },
  { id: "bank", label: "From Banks" },
  { id: "people", label: "From People" },
  { id: "organization", label: "From Organization" },
  { id: "missed_contribution", label: "Missed contribution" },
];
