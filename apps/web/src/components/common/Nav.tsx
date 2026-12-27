'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { NavigationIcon, type NavigationIconName } from './NavigationIcon';

type NavLink = { href: string; label: string; icon: NavigationIconName };

export function Nav({
  links, moreLinks, name, role,
}: {
  links: NavLink[];
  moreLinks: NavLink[];
  name: string;
  role: string;
}) {
  const path = usePathname();
  const [hydratedPath, setHydratedPath] = useState<string | null>(null);
  const moreMenuRef = useRef<HTMLDetailsElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const visibleLinks = role === 'admin'
    ? links
    : links.filter((link) => link.href !== '/dashboard/finance');
  const isActive = (href: string) => {
    if (!hydratedPath) return false;
    return href === '/dashboard' ? hydratedPath === href : hydratedPath.startsWith(href);
  };
  const moreActive = moreLinks.some((link) => isActive(link.href))
    || isActive('/dashboard/phone-book')
    || isActive('/dashboard/books')
    || isActive('/dashboard/profile')
    || isActive('/dashboard/settings');

  const cancelScheduledClose = () => {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const closeMoreMenu = () => {
    cancelScheduledClose();
    if (moreMenuRef.current) moreMenuRef.current.open = false;
  };

  const handleMoreMouseLeave = (event: MouseEvent<HTMLDetailsElement>) => {
    const details = moreMenuRef.current;
    const nextTarget = event.relatedTarget;
    if (details && nextTarget instanceof Node && details.contains(nextTarget)) {
      cancelScheduledClose();
      return;
    }

    cancelScheduledClose();
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      if (details?.matches(":hover")) return;
      closeMoreMenu();
    }, 250);
  };

  useEffect(() => {
    setHydratedPath(path);
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (moreMenuRef.current) moreMenuRef.current.open = false;
  }, [path]);

  useEffect(() => () => {
    if (closeTimerRef.current !== null) clearTimeout(closeTimerRef.current);
  }, []);

  return (
    <nav className="dashboard-nav" aria-label="Dashboard">
      {visibleLinks.map((link) => (
        <Link key={link.href} href={link.href} aria-current={isActive(link.href) ? 'page' : undefined}>
          <NavigationIcon name={link.icon} />
          {link.label}
        </Link>
      ))}
      <details
        ref={moreMenuRef}
        className="dashboard-more"
        onMouseEnter={cancelScheduledClose}
        onMouseLeave={handleMoreMouseLeave}
      >
        <summary className={moreActive ? 'is-active account-trigger' : 'account-trigger'} aria-label={`More menu, ${name} (${role})`}>
          <span className="more-menu-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
            </svg>
          </span>
          <span className="more-chevron" aria-hidden="true" />
        </summary>
        <div className="dashboard-more-menu" onMouseEnter={cancelScheduledClose}>
          {moreLinks.map((link) => (
            <Link key={link.href} href={link.href} onClick={closeMoreMenu} aria-current={isActive(link.href) ? 'page' : undefined}>
              <NavigationIcon name={link.icon} />
              {link.label}
            </Link>
          ))}
          <Link href="/dashboard/profile" onClick={closeMoreMenu} aria-current={isActive('/dashboard/profile') ? 'page' : undefined}>
            <NavigationIcon name="users" />
            Profile
          </Link>
          {role === 'admin' && (
            <Link href="/dashboard/phone-book" onClick={closeMoreMenu} aria-current={isActive('/dashboard/phone-book') ? 'page' : undefined}>
              <NavigationIcon name="phone-book" />
              Phone book
            </Link>
          )}
          <Link href="/dashboard/books" onClick={closeMoreMenu} aria-current={isActive('/dashboard/books') ? 'page' : undefined}>
            <NavigationIcon name="book" />
            Book
          </Link>
          {role === 'admin' && (
            <Link href="/dashboard/settings#other-settings" onClick={closeMoreMenu} aria-current={isActive('/dashboard/settings') ? 'page' : undefined}>
              <NavigationIcon name="settings" />
              Settings
            </Link>
          )}
        </div>
      </details>
    </nav>
  );
}
