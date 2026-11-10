import Link from 'next/link';

export function BlogSettingsTabs({ active }: { active: 'blog' | 'social' }) {
  return (
    <nav className="slider-admin-tabs blog-settings-tabs" aria-label="Blog settings">
      <Link href="/dashboard/blog/settings" aria-current={active === 'blog' ? 'page' : undefined}>Blog</Link>
      <Link href="/dashboard/blog/settings/social-media" aria-current={active === 'social' ? 'page' : undefined}>Social media</Link>
    </nav>
  );
}
