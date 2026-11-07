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
  const moreActive = moreLinks.some((link) => isActive(link.href));
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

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
          <span className="account-avatar" aria-hidden="true">{initials}</span>
          <span className="account-trigger-role">{role}</span>
          <span className="more-chevron" aria-hidden="true" />
        </summary>
        <div className="dashboard-more-menu">
          <p className="dashboard-account-name">{name}<span className={`badge ${role}`}>{role}</span></p>
          {moreLinks.map((link) => (
            <Link key={link.href} href={link.href} onClick={closeMoreMenu} aria-current={isActive(link.href) ? 'page' : undefined}>
              <NavigationIcon name={link.icon} />
              {link.label}
            </Link>
          ))}
          <a href="/logout" onClick={closeMoreMenu}><NavigationIcon name="sign-out" />Sign out</a>
        </div>
      </details>
    </nav>
  );
}
