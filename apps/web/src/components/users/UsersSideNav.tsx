"use client";

import { usePathname } from "next/navigation";
import { CollapsibleSideNav } from "@/components/common/CollapsibleSideNav";
import { NavigationIcon } from "@/components/common/NavigationIcon";

export function UsersSideNav() {
  const pathname = usePathname();

  return (
    <CollapsibleSideNav
      className="user-sidenav"
      title="Account Management"
      ariaLabel="Registration management"
    >
      <a
        href="/dashboard/users"
        aria-current={pathname === "/dashboard/users" ? "location" : undefined}
      >
        <NavigationIcon name="overview" />
        <span className="finance-sidenav-label">Dashboard</span>
      </a>
      <a
        href="/dashboard/users/manage"
        aria-current={
          pathname === "/dashboard/users/manage" ? "location" : undefined
        }
      >
        <NavigationIcon name="users" />
        <span className="finance-sidenav-label">Accounts</span>
      </a>
      <a
        href="/dashboard/users/dns-address"
        aria-current={
          ["/dashboard/users/dns-address", "/dashboard/users/social", "/dashboard/users/website"].includes(pathname)
            ? "location"
            : undefined
        }
      >
        <NavigationIcon name="dns" />
        <span className="finance-sidenav-label">DNS Address</span>
      </a>
      <a
        href="/dashboard/users/system"
        aria-current={
          pathname === "/dashboard/users/system" ? "location" : undefined
        }
      >
        <NavigationIcon name="settings" />
        <span className="finance-sidenav-label">System</span>
      </a>
    </CollapsibleSideNav>
  );
}
