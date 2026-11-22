'use client';

import { useEffect, useState } from 'react';
import { NavigationIcon } from '@/components/common/NavigationIcon';

const sections = [
  { id: 'income', label: 'Income', icon: 'income' },
  { id: 'expense', label: 'Expense', icon: 'expense' },
  { id: 'saving', label: 'Saving', icon: 'saving' },
  { id: 'social-activities', label: 'Social activities', icon: 'social' },
  { id: 'investment', label: 'Investment', icon: 'investment' },
  { id: 'debt', label: 'Debt', icon: 'debt' },
  { id: 'business', label: 'Business', icon: 'business' },
] as const;

const expenseSectionIds = ['expense', 'spending-snapshot', 'monthly-activity', 'expense-management'];

export function FinanceSectionNav() {
  const [activeSection, setActiveSection] = useState('');
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const updateActiveSection = () => {
      const section = window.location.hash.slice(1);
      const activeExpense = expenseSectionIds.includes(section);
      setActiveSection(activeExpense ? 'expense' : sections.some(({ id }) => id === section) ? section : '');
    };

    updateActiveSection();
    window.addEventListener('hashchange', updateActiveSection);
    return () => window.removeEventListener('hashchange', updateActiveSection);
  }, []);

  return (
    <nav
      className="finance-sidenav"
      aria-label="Finance sections"
      data-collapsed={collapsed}
    >
      <div className="finance-sidenav-heading">
        <p className="finance-sidenav-title">Finance</p>
      </div>
      <div className="finance-sidenav-links">
        {sections.map(({ id, label, icon }) => (
          <a
            key={id}
            href={`#${id}`}
            aria-label={label}
            aria-current={activeSection === id ? 'location' : undefined}
            title={collapsed ? label : undefined}
          >
            <NavigationIcon name={icon} />
            <span className="finance-sidenav-label">{label}</span>
          </a>
        ))}
      </div>
      <button
        type="button"
        className="finance-sidenav-toggle"
        aria-label={collapsed ? 'Expand finance menu' : 'Collapse finance menu'}
        aria-expanded={!collapsed}
        title={collapsed ? 'Expand finance menu' : 'Collapse finance menu'}
        onClick={() => setCollapsed((value) => !value)}
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d={collapsed ? "m9 6 6 6-6 6" : "m15 6-6 6 6 6"}
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </nav>
  );
}
