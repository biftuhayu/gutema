'use client';

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'goods', label: 'Goods' },
] as const;

type TabId = (typeof TABS)[number]['id'];

export function AsantiTabs({
  location,
  overview,
  analytics,
  goods,
  leading,
  trailing,
}: {
  location: string;
  overview: ReactNode;
  analytics: ReactNode;
  goods: ReactNode;
  leading?: ReactNode;
  trailing?: Partial<Record<TabId, ReactNode>>;
}) {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const instanceId = useId();
  const panels: Record<TabId, ReactNode> = { overview, analytics, goods };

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
    <div className="asanti-tabs">
      <div className="asanti-tabs-toolbar">
        <div className="asanti-tab-list" role="tablist" aria-label={`${location} sections`}>
          {TABS.map(({ id: tabId, label }, index) => (
            <button
              key={tabId}
              ref={(element) => { tabRefs.current[index] = element; }}
              id={`${instanceId}-${tabId}-tab`}
              type="button"
              role="tab"
              aria-selected={activeTab === tabId}
              aria-controls={`${instanceId}-${tabId}-panel`}
              tabIndex={activeTab === tabId ? 0 : -1}
              onClick={() => setActiveTab(tabId)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              {label}
            </button>
          ))}
        </div>
        {leading && <div className="asanti-tabs-leading">{leading}</div>}
        {trailing && (
          <div className="asanti-tabs-trailing">
            {trailing[activeTab]}
          </div>
        )}
      </div>
      {TABS.map(({ id: tabId }) => (
        <section
          key={tabId}
          id={`${instanceId}-${tabId}-panel`}
          role="tabpanel"
          aria-labelledby={`${instanceId}-${tabId}-tab`}
          tabIndex={0}
          hidden={activeTab !== tabId}
        >
          {panels[tabId]}
        </section>
      ))}
    </div>
  );
}
