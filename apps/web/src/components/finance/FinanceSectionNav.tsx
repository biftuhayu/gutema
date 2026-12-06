'use client';

import { useEffect, useState } from 'react';
import { CollapsibleSideNav } from '@/components/common/CollapsibleSideNav';
import { NavigationIcon } from '@/components/common/NavigationIcon';

const sections = [
  { id: 'finance-overview', label: 'Dashboard', icon: 'summary' },
  { id: 'income', label: 'Income', icon: 'income' },
  { id: 'expense', label: 'Expense', icon: 'expense' },
  { id: 'saving', label: 'Saving', icon: 'saving' },
  { id: 'social-activities', label: 'Social activities', icon: 'social' },
  { id: 'investment', label: 'Investment', icon: 'investment' },
  { id: 'debt', label: 'Debt', icon: 'debt' },
  { id: 'business', label: 'Business', icon: 'business' },
] as const;

const expenseSectionIds = [
  'expense',
  'spending-snapshot',
  'monthly-activity',
  'expense-management',
];

export function FinanceSectionNav() {
  const [activeSection, setActiveSection] = useState('finance-overview');

  useEffect(() => {
    const updateActiveSection = () => {
      const section = window.location.hash.slice(1);
      const activeId = expenseSectionIds.includes(section)
        ? 'expense'
        : sections.find(({ id }) => id === section)?.id;
      setActiveSection(activeId ?? 'finance-overview');

      if (activeId && document.getElementById(section)) {
        window.requestAnimationFrame(() => {
          document.getElementById(section)?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        });
      }
    };

    updateActiveSection();
    window.addEventListener('hashchange', updateActiveSection);
    return () => window.removeEventListener('hashchange', updateActiveSection);
  }, []);

  return (
    <CollapsibleSideNav title="Finance" ariaLabel="Finance sections">
      {sections.map(({ id, label, icon }) => (
        <a
          key={id}
          href={`#${id}`}
          aria-label={label}
          aria-current={activeSection === id ? 'location' : undefined}
        >
          <NavigationIcon name={icon} />
          <span className="finance-sidenav-label">{label}</span>
        </a>
      ))}
    </CollapsibleSideNav>
  );
}
