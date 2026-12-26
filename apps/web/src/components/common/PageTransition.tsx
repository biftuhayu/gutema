'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const previousPath = useRef(pathname);
  const isNavigating = previousPath.current !== pathname;

  useEffect(() => {
    previousPath.current = pathname;
  }, [pathname]);

  return (
    <div
      key={pathname}
      className={`dashboard-page-transition${isNavigating ? ' is-entering' : ''}`}
    >
      {children}
    </div>
  );
}
