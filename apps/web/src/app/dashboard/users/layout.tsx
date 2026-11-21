import { redirect } from "next/navigation";
import { NavigationIcon } from "@/components/NavigationIcon";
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
      <nav
        className="finance-sidenav user-sidenav"
        aria-label="Registration management"
      >
        <p className="finance-sidenav-title">Account Management</p>
        <a href="/dashboard/users">
          <NavigationIcon name="overview" />
          Registration overview
        </a>
        <a href="/dashboard/users/manage">
          <NavigationIcon name="users" />
          Manage registrations
        </a>
      </nav>
      <div className="user-management-content">{children}</div>
    </div>
  );
}
