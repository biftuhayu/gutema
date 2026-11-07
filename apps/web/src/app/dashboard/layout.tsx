import Link from 'next/link';
import { Nav } from '@/components/Nav';
import { getMe } from '@/lib/api';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const me = await getMe();
  const links = [
    { href: '/dashboard', label: 'Overview', icon: 'overview' as const },
    { href: '/dashboard/tours', label: 'Tours', icon: 'tours' as const },
    { href: '/dashboard/finance', label: 'Finance', icon: 'finance' as const },
  ];
  const moreLinks = [
    { href: '/dashboard/resources', label: 'Resources', icon: 'resources' as const },
    { href: '/dashboard/blog/posts', label: 'Blog', icon: 'blog' as const },
    ...(me.role === 'admin' ? [{ href: '/dashboard/users', label: 'Users', icon: 'users' as const }] : []),
  ];
  return (
    <div className="shell">
      <header className="dashboard-topbar">
        <div className="dashboard-header-inner">
          <Link href="/dashboard" className="dashboard-brand">
            <span className="dashboard-logo" aria-hidden="true">G</span>
            <span>Gutema</span>
          </Link>
          <Nav links={links} moreLinks={moreLinks} name={me.name} role={me.role} />
        </div>
      </header>
      <main className="main">
        <div className="dashboard-content">{children}</div>
        <footer className="dashboard-footer">
          <span>Gutema Operations</span>
          <span>Workspace for admins and operators</span>
        </footer>
      </main>
    </div>
  );
}
