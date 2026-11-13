'use client';

import { useEffect, useState } from 'react';
import { NavigationIcon } from '@/components/NavigationIcon';

const sections = [
  { id: 'income', label: 'Income', icon: 'income' },
  { id: 'expense', label: 'Expense', icon: 'expense' },
  { id: 'saving', label: 'Saving', icon: 'saving' },
  { id: 'social-activities', label: 'Social activities', icon: 'social' },
  { id: 'investment', label: 'Investment', icon: 'investment' },
  { id: 'debt', label: 'Debt', icon: 'debt' },
] as const;

const expenseSectionIds = ['expense', 'spending-snapshot', 'monthly-activity', 'expense-management'];

export function FinanceSectionNav() {
  const [activeSection, setActiveSection] = useState('');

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
    <nav className="finance-sidenav" aria-label="Finance sections">
      <p className="finance-sidenav-title">Finance</p>
      {sections.map(({ id, label, icon }) => (
        <a key={id} href={`#${id}`} aria-current={activeSection === id ? 'location' : undefined}>
          <NavigationIcon name={icon} />
          {label}
        </a>
      ))}
    </nav>
  );
}
