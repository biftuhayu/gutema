import Link from 'next/link';

export function SliderAdminTabs({ active }: { active: 'homepage' | 'dashboard' | 'logo' }) {
  return (
    <nav className="slider-admin-tabs blog-settings-tabs" aria-label="Slide settings">
      <Link href="/dashboard/blog/slider" aria-current={active === 'homepage' ? 'page' : undefined}>Homepage</Link>
      <Link href="/dashboard/blog/slider/dashboard" aria-current={active === 'dashboard' ? 'page' : undefined}>Dashboard</Link>
      <Link href="/dashboard/blog/slider/logo" aria-current={active === 'logo' ? 'page' : undefined}>Logo</Link>
    </nav>
  );
}
