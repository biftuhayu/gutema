'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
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

type FinanceSection = (typeof sections)[number]['id'];
type FinanceSearchParams = {
  date?: string;
  month?: string;
  q?: string;
  section?: string | string[];
};

function isFinanceSection(value: string): value is FinanceSection {
  return sections.some(({ id }) => id === value);
}

export function FinanceSectionNav({
  activeSection,
  searchParams,
}: {
  activeSection: FinanceSection;
  searchParams: FinanceSearchParams;
}) {
  const router = useRouter();

  useEffect(() => {
    const hash = window.location.hash.slice(1);
    const hashSection = hash === 'spending-snapshot'
      || hash === 'monthly-activity'
      || hash === 'expense-management'
      ? 'expense'
      : hash;
    if (
      searchParams.section
      || !isFinanceSection(hashSection)
      || hashSection === activeSection
    ) return;

    const params = new URLSearchParams();
    for (const key of ['date', 'month', 'q'] as const) {
      const value = searchParams[key];
      if (value) params.set(key, value);
    }
    params.set('section', hashSection);
    router.replace(`/dashboard/finance?${params.toString()}#${hash}`, { scroll: false });
  }, [activeSection, router, searchParams]);

  return (
    <CollapsibleSideNav title="Finance" ariaLabel="Finance sections">
      {sections.map(({ id, label, icon }) => (
        <Link
          key={id}
          href={sectionHref(id, searchParams)}
          prefetch={false}
          aria-label={label}
          aria-current={activeSection === id ? 'location' : undefined}
        >
          <NavigationIcon name={icon} />
          <span className="finance-sidenav-label">{label}</span>
        </Link>
      ))}
    </CollapsibleSideNav>
  );
}

function sectionHref(section: FinanceSection, searchParams: FinanceSearchParams) {
  const params = new URLSearchParams();
  for (const key of ['date', 'month', 'q'] as const) {
    const value = searchParams[key];
    if (value) params.set(key, value);
  }
  params.set('section', section);
  return `/dashboard/finance?${params.toString()}#${section}`;
}
