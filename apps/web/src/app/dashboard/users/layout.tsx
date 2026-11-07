import { redirect } from 'next/navigation';
import { NavigationIcon } from '@/components/NavigationIcon';
import { getMe } from '@/lib/api';

export default async function UsersLayout({ children }: { children: React.ReactNode }) {
  const me = await getMe();
  if (me.role !== 'admin') redirect('/dashboard');

  return (
    <div className="user-management-layout">
      <nav className="finance-sidenav user-sidenav" aria-label="User management">
        <p className="finance-sidenav-title">Users</p>
        <a href="/dashboard/users"><NavigationIcon name="overview" />User overview</a>
        <a href="/dashboard/users/create"><NavigationIcon name="users" />Create user</a>
        <a href="/dashboard/users/manage"><NavigationIcon name="users" />Manage users</a>
      </nav>
      <div className="user-management-content">{children}</div>
    </div>
  );
}
