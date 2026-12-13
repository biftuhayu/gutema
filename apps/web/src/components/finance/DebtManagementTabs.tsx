"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { DebtSource } from "@app/types";
import { debtSources } from "@/components/finance/debtSources";

const tabs = [
  { id: "overview", label: "Overview" },
  { id: "borrowed", label: "I owe" },
  { id: "lent", label: "I lent" },
] as const;

type DebtTab = (typeof tabs)[number]["id"];

function TabIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const debtTabIcons: Record<DebtTab, ReactNode> = {
  overview: (
    <TabIcon>
      <path d="M4 19V5M4 19h16M8 16v-4m4 4V8m4 8v-6" />
    </TabIcon>
  ),
  borrowed: (
    <TabIcon>
      <path d="m17 7-10 10m0-10v10h10" />
    </TabIcon>
  ),
  lent: (
    <TabIcon>
      <path d="M7 17 17 7M7 7h10v10" />
    </TabIcon>
  ),
};

const debtSourceIcons: Record<DebtSource, ReactNode> = {
  wallet: (
    <TabIcon>
      <rect x="3" y="6" width="18" height="13" rx="2" />
      <path d="M3 10h18m-5 5h.01" />
    </TabIcon>
  ),
  bank: (
    <TabIcon>
      <path d="m3 9 9-5 9 5M5 10v8m4-8v8m6-8v8m4-8v8M3 20h18M2 22h20" />
    </TabIcon>
  ),
  people: (
    <TabIcon>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </TabIcon>
  ),
  organization: (
    <TabIcon>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M9 7h2m2 0h2M9 11h2m2 0h2M9 15h2m2 0h2m-5 6v-3h4v3" />
    </TabIcon>
  ),
  missed_contribution: (
    <TabIcon>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18m-9 4v3m0 2h.01" />
    </TabIcon>
  ),
};

export function DebtManagementTabs({
  overview,
  borrowed,
  lent,
}: {
  overview: ReactNode;
  borrowed: ReactNode;
  lent: ReactNode;
}) {
  const [activeTab, setActiveTab] = useState<DebtTab>("overview");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const panels: Record<DebtTab, ReactNode> = { overview, borrowed, lent };

  function handleKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let nextIndex: number | undefined;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
    if (event.key === "ArrowLeft")
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = tabs.length - 1;
    if (nextIndex === undefined) return;

    event.preventDefault();
    setActiveTab(tabs[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <div className="debt-management-tabs mt-1">
      <div
        className="debt-tabs"
        role="tablist"
        aria-label="Debt management sections"
      >
        {tabs.map(({ id, label }, index) => (
          <button
            key={id}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            id={`debt-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            aria-controls={`debt-panel-${id}`}
            tabIndex={activeTab === id ? 0 : -1}
            onClick={() => setActiveTab(id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className="debt-tab"
          >
            {debtTabIcons[id]}
            {label}
          </button>
        ))}
      </div>
      {tabs.map(({ id }) => (
        <div
          key={id}
          id={`debt-panel-${id}`}
          role="tabpanel"
          aria-labelledby={`debt-tab-${id}`}
          tabIndex={0}
          hidden={activeTab !== id}
          className="pt-0 focus:outline-none"
        >
          {panels[id]}
        </div>
      ))}
    </div>
  );
}

export function DebtSourceTabs({
  sources,
}: {
  sources: {
    id: DebtSource;
    label: string;
    count: number;
    content: ReactNode;
  }[];
}) {
  const [activeSource, setActiveSource] = useState<DebtSource>(
    () => sources.find(({ count }) => count > 0)?.id ?? debtSources[0].id,
  );
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let nextIndex: number | undefined;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % sources.length;
    if (event.key === "ArrowLeft")
      nextIndex = (index - 1 + sources.length) % sources.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = sources.length - 1;
    if (nextIndex === undefined) return;

    event.preventDefault();
    setActiveSource(sources[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <div>
      <div
        className="debt-source-tabs"
        role="tablist"
        aria-label="I owe by source"
      >
        {sources.map(({ id, label }, index) => (
          <button
            key={id}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            id={`debt-source-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={activeSource === id}
            aria-controls={`debt-source-panel-${id}`}
            tabIndex={activeSource === id ? 0 : -1}
            onClick={() => setActiveSource(id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className="debt-source-tab"
          >
            {debtSourceIcons[id]}
            {label}
          </button>
        ))}
      </div>
      {sources.map(({ id, content }) => (
        <div
          key={id}
          id={`debt-source-panel-${id}`}
          role="tabpanel"
          aria-labelledby={`debt-source-tab-${id}`}
          tabIndex={0}
          hidden={activeSource !== id}
          className="space-y-3 pt-4 focus:outline-none"
        >
          {content}
        </div>
      ))}
    </div>
  );
}
