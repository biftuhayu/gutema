"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";

const tabs = [
  { id: "overview", label: "Overview" },
  { id: "borrowed", label: "I owe" },
  { id: "lent", label: "Owed to me" },
] as const;

type DebtTab = (typeof tabs)[number]["id"];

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
    <div className="mt-6">
      <div
        className="flex overflow-x-auto border-b border-[var(--line)]"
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
            className={`shrink-0 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
              activeTab === id
                ? "border-[var(--primary)] text-[var(--primary)]"
                : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
            }`}
          >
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
          className="pt-6 focus:outline-none"
        >
          {panels[id]}
        </div>
      ))}
    </div>
  );
}
