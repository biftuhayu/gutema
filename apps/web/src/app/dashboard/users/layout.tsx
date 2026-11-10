import { redirect } from 'next/navigation';
import { NavigationIcon } from '@/components/NavigationIcon';
import { getMe } from '@/lib/api';

export default async function UsersLayout({ children }: { children: React.ReactNode }) {
  const me = await getMe();
  if (me.role !== 'admin') redirect('/dashboard');

  return (
    <div className="user-management-layout">
      <nav className="finance-sidenav user-sidenav" aria-label="Account management">
        <p className="finance-sidenav-title">Accounts</p>
        <a href="/dashboard/users"><NavigationIcon name="overview" />Account overview</a>
        <a href="/dashboard/users/create"><NavigationIcon name="users" />Create account</a>
        <a href="/dashboard/users/manage"><NavigationIcon name="users" />Manage accounts</a>
      </nav>
      <div className="user-management-content">{children}</div>
    </div>
  );
}
