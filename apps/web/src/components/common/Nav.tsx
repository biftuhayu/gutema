'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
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
  const moreMenuRef = useRef<HTMLDetailsElement>(null);
  const isActive = (href: string) => href === '/dashboard' ? path === href : path.startsWith(href);
  const moreActive = moreLinks.some((link) => isActive(link.href))
    || isActive('/dashboard/phone-book')
    || isActive('/dashboard/profile')
    || isActive('/dashboard/settings');

  useEffect(() => {
    if (moreMenuRef.current) moreMenuRef.current.open = false;
  }, [path]);

  const closeMoreMenu = () => {
    if (moreMenuRef.current) moreMenuRef.current.open = false;
  };

  return (
    <nav className="dashboard-nav" aria-label="Dashboard">
      {links.map((link) => (
        <Link key={link.href} href={link.href} aria-current={isActive(link.href) ? 'page' : undefined}>
          <NavigationIcon name={link.icon} />
          {link.label}
        </Link>
      ))}
      <details ref={moreMenuRef} className="dashboard-more">
        <summary className={moreActive ? 'is-active account-trigger' : 'account-trigger'} aria-label={`${name}, ${role} account menu`}>
          <span className="account-trigger-role">More</span>
          <span className="more-chevron" aria-hidden="true" />
        </summary>
        <div className="dashboard-more-menu">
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
          <Link href="/dashboard/phone-book" onClick={closeMoreMenu} aria-current={isActive('/dashboard/phone-book') ? 'page' : undefined}>
            <NavigationIcon name="phone-book" />
            Phone book
          </Link>
          <Link href="/dashboard/settings" onClick={closeMoreMenu} aria-current={isActive('/dashboard/settings') ? 'page' : undefined}>
            <NavigationIcon name="settings" />
            Settings
          </Link>
          <a href="/logout" onClick={closeMoreMenu}><NavigationIcon name="sign-out" />Sign out</a>
        </div>
      </details>
    </nav>
  );
}
