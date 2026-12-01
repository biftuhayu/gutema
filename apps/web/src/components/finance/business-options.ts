import type { BusinessSector, BusinessStatus } from "@app/types";

export const businessSectorOptions: { value: BusinessSector; label: string }[] = [
  { value: "retail", label: "Retail" },
  { value: "agriculture", label: "Agriculture" },
  { value: "services", label: "Services" },
  { value: "manufacturing", label: "Manufacturing" },
  { value: "transport", label: "Transport" },
  { value: "hospitality", label: "Hospitality" },
  { value: "technology", label: "Technology" },
  { value: "other", label: "Other" },
];

export const businessStatusOptions: { value: BusinessStatus; label: string }[] =
  [
    { value: "planned", label: "Planned" },
    { value: "active", label: "Active" },
    { value: "paused", label: "Paused" },
    { value: "closed", label: "Closed" },
  ];

export const businessSectorLabels: Record<BusinessSector, string> = {
  retail: "Retail",
  agriculture: "Agriculture",
  services: "Services",
  manufacturing: "Manufacturing",
  transport: "Transport",
  hospitality: "Hospitality",
  technology: "Technology",
  other: "Other",
};

export const businessStatusLabels: Record<BusinessStatus, string> = {
  planned: "Planned",
  active: "Active",
  paused: "Paused",
  closed: "Closed",
};
