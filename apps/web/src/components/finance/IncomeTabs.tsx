"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";

const tabs = [
  { id: "record", label: "Record income" },
  { id: "manage", label: "Manage income" },
] as const;

type IncomeTab = (typeof tabs)[number]["id"];

export function IncomeTabs({
  record,
  manage,
  children,
}: {
  record: ReactNode;
  manage: ReactNode;
  children?: ReactNode;
}) {
  const [activeTab, setActiveTab] = useState<IncomeTab>("record");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const panels: Record<IncomeTab, ReactNode> = { record, manage };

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
    <div className="income-section-tabs" data-active-tab={activeTab}>
      <div
        className="income-tab-list"
        role="tablist"
        aria-label="Income sections"
      >
        {tabs.map(({ id, label }, index) => (
          <button
            key={id}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            id={`income-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            aria-controls={`income-panel-${id}`}
            tabIndex={activeTab === id ? 0 : -1}
            onClick={() => setActiveTab(id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {label}
          </button>
        ))}
      </div>
      {tabs.map(({ id }) => (
        <div
          key={id}
          id={`income-panel-${id}`}
          role="tabpanel"
          aria-labelledby={`income-tab-${id}`}
          tabIndex={0}
          hidden={activeTab !== id}
          data-expandable-graph
          className={`income-tab-panel${id === "manage" ? " income-tab-panel-manage" : ""}`}
        >
          {panels[id]}
          {id === "record" ? children : null}
        </div>
      ))}
    </div>
  );
}
