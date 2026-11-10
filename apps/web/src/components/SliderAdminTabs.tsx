import Link from 'next/link';

export function SliderAdminTabs({ active }: { active: 'photos' | 'logo' }) {
  return (
    <nav className="slider-admin-tabs blog-settings-tabs" aria-label="Slide settings">
      <Link href="/dashboard/blog/slider" aria-current={active === 'photos' ? 'page' : undefined}>Photos</Link>
      <Link href="/dashboard/blog/slider/logo" aria-current={active === 'logo' ? 'page' : undefined}>Logo</Link>
    </nav>
  );
}
