import type { InvestmentStatus, InvestmentType } from "@app/types";

export const investmentTypeOptions: {
  value: InvestmentType;
  label: string;
}[] = [
  { value: "business", label: "Business" },
  { value: "agriculture", label: "Agriculture" },
  { value: "real_estate", label: "Real estate" },
  { value: "stocks", label: "Stocks" },
  { value: "bonds", label: "Bonds" },
  { value: "plc", label: "PLC" },
  { value: "cooperative", label: "Cooperative" },
  { value: "other", label: "Other" },
];

export const investmentStatusOptions: {
  value: InvestmentStatus;
  label: string;
}[] = [
  { value: "planned", label: "Planned" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "exited", label: "Exited" },
];

export const investmentTypeLabels: Record<InvestmentType, string> = {
  business: "Business",
  agriculture: "Agriculture",
  real_estate: "Real estate",
  stocks: "Stocks",
  bonds: "Bonds",
  plc: "PLC",
  cooperative: "Cooperative",
  other: "Other",
};

export const investmentStatusLabels: Record<InvestmentStatus, string> = {
  planned: "Planned",
  active: "Active",
  paused: "Paused",
  exited: "Exited",
};
