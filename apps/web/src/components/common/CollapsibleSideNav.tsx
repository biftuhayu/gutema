"use client";

import { useState, type ReactNode } from "react";

export function CollapsibleSideNav({
  title,
  ariaLabel,
  className = "",
  children,
}: {
  title: string;
  ariaLabel: string;
  className?: string;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <nav
      className={`finance-sidenav ${className}`.trim()}
      aria-label={ariaLabel}
      data-collapsed={collapsed}
    >
      <div className="finance-sidenav-heading">
        <p className="finance-sidenav-title">{title}</p>
      </div>
      <div className="finance-sidenav-links">{children}</div>
      <button
        type="button"
        className="finance-sidenav-toggle"
        aria-label={collapsed ? `Expand ${title} menu` : `Collapse ${title} menu`}
        aria-expanded={!collapsed}
        title={collapsed ? `Expand ${title} menu` : `Collapse ${title} menu`}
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
