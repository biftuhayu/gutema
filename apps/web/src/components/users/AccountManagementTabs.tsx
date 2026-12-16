import Link from "next/link";
import type { DnsAddressCategory } from "@app/types";

const TABS: { category: DnsAddressCategory; label: string; href: string }[] = [
  { category: "dns", label: "DNS Account", href: "/dashboard/users/dns-address" },
  { category: "social", label: "Social", href: "/dashboard/users/social" },
  { category: "website", label: "Website", href: "/dashboard/users/website" },
];

export function AccountManagementTabs({
  active,
}: {
  active: DnsAddressCategory;
}) {
  return (
    <nav
      className="slider-admin-tabs blog-settings-tabs account-management-tabs"
      aria-label="Account categories"
    >
      {TABS.map((tab) => (
        <Link
          key={tab.category}
          href={tab.href}
          aria-current={active === tab.category ? "page" : undefined}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
