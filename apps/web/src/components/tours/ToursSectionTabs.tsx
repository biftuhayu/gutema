'use client';

import { useEffect, useRef, useTransition, type KeyboardEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { NavigationIcon } from '@/components/common/NavigationIcon';

const tabs = [
  { id: 'tour-analytics', label: 'Overview' },
  { id: 'tour-overview', label: 'Trip' },
  { id: 'visited', label: 'Visited tours' },
  { id: 'visited-places', label: 'Visited places' },
  { id: 'my-footprint', label: 'Maps' },
] as const;

type ToursTab = (typeof tabs)[number]['id'];

function getToursTab(hash: string): ToursTab | null {
  const section = hash.slice(1);
  if (section === 'tour-overview' || section === 'plan-a-tour') return 'tour-overview';
  if (section === 'visited') return 'visited';
  if (section === 'my-footprint') return 'my-footprint';
  if (section === 'visited-places' || section.startsWith('visited-place-')) return 'visited-places';
  if (section === 'tour-analytics') return 'tour-analytics';
  return null;
}

function isToursTab(value: string | null): value is ToursTab {
  return tabs.some(({ id }) => id === value);
}

export function ToursSectionTabs({
  activeTab,
  overview,
  dashboard,
  visitedTours,
  visitedPlaces,
  footprint,
}: {
  activeTab: ToursTab;
  overview: ReactNode;
  dashboard: ReactNode;
  visitedTours: ReactNode;
  visitedPlaces: ReactNode;
  footprint: ReactNode;
}) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const panels: Record<ToursTab, ReactNode> = {
    'tour-analytics': overview,
    'tour-overview': dashboard,
    visited: visitedTours,
    'visited-places': visitedPlaces,
    'my-footprint': footprint,
  };

  useEffect(() => {
    let firstScrollFrame = 0;
    let secondScrollFrame = 0;
    const syncTab = () => {
      const { hash, search } = window.location;
      const params = new URLSearchParams(search);
      const queryTab = params.get('section');
      const hashTab = getToursTab(hash);
      const nextTab = hashTab ?? (isToursTab(queryTab) ? queryTab : activeTab);
      if (queryTab !== nextTab && (queryTab !== null || hashTab !== null)) {
        params.set('section', nextTab);
        const query = params.toString();
        router.replace(`/dashboard/tours${query ? `?${query}` : ''}${hash}`, { scroll: false });
      }

      const targetId = hash.slice(1);
      if (!targetId.startsWith('visited-place-year-')) return;

      window.cancelAnimationFrame(firstScrollFrame);
      window.cancelAnimationFrame(secondScrollFrame);
      firstScrollFrame = window.requestAnimationFrame(() => {
        secondScrollFrame = window.requestAnimationFrame(() => {
          document.getElementById(targetId)?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        });
      });
    };
    syncTab();
    window.addEventListener('hashchange', syncTab);
    window.addEventListener('popstate', syncTab);
    return () => {
      window.cancelAnimationFrame(firstScrollFrame);
      window.cancelAnimationFrame(secondScrollFrame);
      window.removeEventListener('hashchange', syncTab);
      window.removeEventListener('popstate', syncTab);
    };
  }, [activeTab, router]);

  function selectTab(id: ToursTab) {
    const params = new URLSearchParams(window.location.search);
    params.set('section', id);
    startTransition(() => {
      router.push(`/dashboard/tours?${params.toString()}#${id}`, { scroll: false });
    });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | undefined;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = tabs.length - 1;
    if (nextIndex === undefined) return;

    event.preventDefault();
    const nextTab = tabs[nextIndex];
    selectTab(nextTab.id);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <>
      <div className="tours-section-bar">
        <div className="tours-section-tabs" role="tablist" aria-label="Tour sections" aria-busy={isPending}>
          {tabs.map(({ id, label }, index) => (
            <button
              key={id}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              id={`tours-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              aria-controls={`tours-panel-${id}`}
              tabIndex={activeTab === id ? 0 : -1}
              onClick={() => selectTab(id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              {id === 'tour-analytics' && <NavigationIcon name="summary" />}
              {id === 'tour-overview' && <NavigationIcon name="tours" />}
              {id === 'visited' && <NavigationIcon name="tours" />}
              {id === 'visited-places' && <NavigationIcon name="tours" />}
              {id === 'my-footprint' && <NavigationIcon name="map" />}
              {label}
            </button>
          ))}
        </div>
      </div>
      {tabs.map(({ id }) => (
        <div
          key={id}
          id={`tours-panel-${id}`}
          role="tabpanel"
          aria-labelledby={`tours-tab-${id}`}
          tabIndex={0}
          hidden={activeTab !== id}
          className="tours-section-panel"
        >
          {activeTab === id && panels[id]}
        </div>
      ))}
    </>
  );
}
