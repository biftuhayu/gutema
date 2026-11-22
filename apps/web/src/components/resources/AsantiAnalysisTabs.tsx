'use client';

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

const TABS = [
  { id: 'goods', label: 'Goods summary' },
  { id: 'colors', label: 'Color summary' },
] as const;

type TabId = (typeof TABS)[number]['id'];

export function AsantiAnalysisTabs({
  goods,
  colors,
}: {
  goods: ReactNode;
  colors: ReactNode;
}) {
  const [activeTab, setActiveTab] = useState<TabId>('goods');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const id = useId();
  const panels: Record<TabId, ReactNode> = { goods, colors };

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | undefined;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = TABS.length - 1;
    if (nextIndex === undefined) return;

    event.preventDefault();
    setActiveTab(TABS[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <div className="asanti-analysis-tabs">
      <div className="asanti-tab-list" role="tablist" aria-label="Analysis tables">
        {TABS.map(({ id: tabId, label }, index) => (
          <button
            key={tabId}
            ref={(element) => { tabRefs.current[index] = element; }}
            id={`${id}-${tabId}-tab`}
            type="button"
            role="tab"
            aria-selected={activeTab === tabId}
            aria-controls={`${id}-${tabId}-panel`}
            tabIndex={activeTab === tabId ? 0 : -1}
            onClick={() => setActiveTab(tabId)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {label}
          </button>
        ))}
      </div>
      {TABS.map(({ id: tabId }) => (
        <section
          key={tabId}
          id={`${id}-${tabId}-panel`}
          role="tabpanel"
          aria-labelledby={`${id}-${tabId}-tab`}
          tabIndex={0}
          hidden={activeTab !== tabId}
        >
          {panels[tabId]}
        </section>
      ))}
    </div>
  );
}
