'use client';

import { useEffect, useState } from 'react';
import { CollapsibleSideNav } from '@/components/common/CollapsibleSideNav';
import { NavigationIcon } from '@/components/common/NavigationIcon';

function getActiveSection(hash: string) {
  const section = hash.slice(1);
  return section === 'visited'
    || section === 'visited-places'
    || section === 'my-footprint'
    || section.startsWith('visited-place-')
    || section === 'plan-a-tour'
    ? 'visited'
    : 'tour-overview';
}

export function ToursSectionNav() {
  const [activeSection, setActiveSection] = useState('tour-overview');

  useEffect(() => {
    const updateActiveSection = () => {
      setActiveSection(getActiveSection(window.location.hash));
    };

    updateActiveSection();
    window.addEventListener('hashchange', updateActiveSection);
    return () => window.removeEventListener('hashchange', updateActiveSection);
  }, []);

  return (
    <CollapsibleSideNav
      title="Business Ideas"
      ariaLabel="Business idea sections"
      className="tours-sidenav"
    >
      <a
        href="#tour-overview"
        aria-current={activeSection === 'tour-overview' ? 'location' : undefined}
      >
        <NavigationIcon name="summary" />
        <span className="finance-sidenav-label">Dashboard</span>
      </a>
      <a
        href="#visited"
        aria-current={activeSection === 'visited' ? 'location' : undefined}
      >
        <NavigationIcon name="tours" />
        <span className="finance-sidenav-label">Visited</span>
      </a>
    </CollapsibleSideNav>
  );
}
