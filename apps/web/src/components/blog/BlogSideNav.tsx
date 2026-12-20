"use client";

import { usePathname } from "next/navigation";
import { CollapsibleSideNav } from "@/components/common/CollapsibleSideNav";
import { NavigationIcon } from "@/components/common/NavigationIcon";

function isActivePath(pathname: string, path: string) {
  return pathname === path || pathname.startsWith(`${path}/`);
}

export function BlogSideNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();

  return (
    <CollapsibleSideNav
      className="user-sidenav"
      title="Olmaa Har'aa"
      ariaLabel="Blog sections"
    >
      <a
        href="/dashboard/blog/view"
        aria-current={isActivePath(pathname, "/dashboard/blog/view") ? "location" : undefined}
      >
        <NavigationIcon name="eye" />
        <span className="finance-sidenav-label">Blog view</span>
      </a>
      <a
        href="/dashboard/blog/posts"
        aria-current={isActivePath(pathname, "/dashboard/blog/posts") ? "location" : undefined}
      >
        <NavigationIcon name="blog" />
        <span className="finance-sidenav-label">Blog posts</span>
      </a>
      {isAdmin && (
        <>
          <a
            href="/dashboard/blog/slider"
            aria-current={isActivePath(pathname, "/dashboard/blog/slider") ? "location" : undefined}
          >
            <NavigationIcon name="image" />
            <span className="finance-sidenav-label">Slider</span>
          </a>
          <hr className="blog-sidenav-divider" />
          <a
            href="/dashboard/blog/settings"
            aria-current={isActivePath(pathname, "/dashboard/blog/settings") ? "location" : undefined}
          >
            <NavigationIcon name="settings" />
            <span className="finance-sidenav-label">Blog settings</span>
          </a>
        </>
      )}
    </CollapsibleSideNav>
  );
}
