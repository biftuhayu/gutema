'use client';

import { useEffect, useState } from 'react';

const tabs = [
  { id: 'spending-snapshot', label: 'Spending Snapshot' },
  { id: 'monthly-activity', label: 'Monthly Activity' },
  { id: 'expense-management', label: 'Expense Management' },
] as const;

const defaultTab = tabs[0].id;

export function ExpenseSectionTabs() {
  const [activeTab, setActiveTab] =
    useState<(typeof tabs)[number]['id']>(defaultTab);

  useEffect(() => {
    const updateActiveTab = () => {
      const hash = window.location.hash.slice(1);
      setActiveTab(tabs.find(({ id }) => id === hash)?.id ?? defaultTab);

      if (hash) {
        window.requestAnimationFrame(() => {
          document.getElementById(hash)?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        });
      }
    };

    updateActiveTab();
    window.addEventListener('hashchange', updateActiveTab);
    return () => window.removeEventListener('hashchange', updateActiveTab);
  }, []);

  return (
    <nav className="expense-tabs" aria-label="Expense sections">
      {tabs.map(({ id, label }) => (
        <a
          key={id}
          href={`#${id}`}
          aria-current={activeTab === id ? 'location' : undefined}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
