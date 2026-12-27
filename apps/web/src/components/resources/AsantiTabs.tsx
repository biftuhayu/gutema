'use client';

import { createContext, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'goods', label: 'Goods' },
] as const;

type TabId = (typeof TABS)[number]['id'];

export const AsantiGoodsSearchContext = createContext<{ query: string } | null>(null);

export function AsantiTabs({
  location,
  overview,
  analytics,
  goods,
  leading,
  trailing,
  goodsSearch = true,
}: {
  location: string;
  overview: ReactNode;
  analytics: ReactNode;
  goods: ReactNode;
  leading?: ReactNode;
  trailing?: Partial<Record<TabId, ReactNode>>;
  goodsSearch?: boolean;
}) {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [searchText, setSearchText] = useState('');
  const [query, setQuery] = useState('');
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
    <AsantiGoodsSearchContext.Provider value={{ query }}>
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
        {(leading || (goodsSearch && activeTab === 'goods')) && (
          <div className="asanti-tabs-leading">
            {goodsSearch && activeTab === 'goods' && (
              <form
                className="log-management-search asanti-goods-search asanti-goods-search-inline"
                role="search"
                onSubmit={(event) => {
                  event.preventDefault();
                  setQuery(searchText.trim());
                }}
              >
                <label className="sr-only" htmlFor={`goods-search-${instanceId}`}>Search goods</label>
                <input
                  id={`goods-search-${instanceId}`}
                  type="search"
                  value={searchText}
                  aria-label="Search goods, units, colors, remarks, or dates"
                  placeholder="Search goods, units, colors, remarks, or dates"
                  onChange={(event) => setSearchText(event.currentTarget.value)}
                />
                <button className="btn btn-secondary" type="submit">
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="10.8" cy="10.8" r="6.3" />
                    <path d="m15.5 15.5 4.2 4.2" />
                  </svg>
                  Search
                </button>
              </form>
            )}
            {leading}
          </div>
        )}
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
    </AsantiGoodsSearchContext.Provider>
  );
}
