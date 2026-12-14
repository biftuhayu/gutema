import { redirect } from "next/navigation";
import { CollapsibleSideNav } from "@/components/common/CollapsibleSideNav";
import { NavigationIcon } from "@/components/common/NavigationIcon";
import { getMe } from "@/lib/api";

export default async function UsersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const me = await getMe();
  if (me.role !== "admin") redirect("/dashboard");

  return (
    <div className="user-management-layout">
      <CollapsibleSideNav
        className="user-sidenav"
        title="Account Management"
        ariaLabel="Registration management"
      >
        <a href="/dashboard/users">
          <NavigationIcon name="overview" />
          <span className="finance-sidenav-label">Account Dashboard</span>
        </a>
        <a href="/dashboard/users/manage">
          <NavigationIcon name="users" />
          <span className="finance-sidenav-label">Manage Accounts</span>
        </a>
        <a href="/dashboard/users/dns-address">
          <NavigationIcon name="dns" />
          <span className="finance-sidenav-label">DNS Address</span>
        </a>
        <a href="/dashboard/users#system-management">
          <NavigationIcon name="settings" />
          <span className="finance-sidenav-label">System management</span>
        </a>
      </CollapsibleSideNav>
      <div className="user-management-content">{children}</div>
    </div>
  );
}
