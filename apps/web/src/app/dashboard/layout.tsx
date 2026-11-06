import Link from 'next/link';
import { Nav } from '@/components/Nav';
import { getMe } from '@/lib/api';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const me = await getMe();
  const links = [
    { href: '/dashboard', label: 'Overview' },
    { href: '/dashboard/tours', label: 'Tours' },
    { href: '/dashboard/resources', label: 'Resources' },
    { href: '/dashboard/finance', label: 'Finance' },
    { href: '/dashboard/posts', label: 'Blog posts' },
    ...(me.role === 'admin' ? [{ href: '/dashboard/users', label: 'Users' }] : []),
  ];
  return (
    <div className="shell">
      <aside className="sidebar">
        <Link href="/" className="brand">TourDesk</Link>
        <Nav links={links} />
        <div className="who">
          <div>{me.name}</div>
          <span className={`badge ${me.role}`}>{me.role}</span>
          <p style={{ marginTop: '.75rem' }}><a href="/logout">Sign out</a></p>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
