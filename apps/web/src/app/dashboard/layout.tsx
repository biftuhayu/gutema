import Link from 'next/link';
import { Suspense } from 'react';
import { Nav } from '@/components/common/Nav';
import { ProfilePhoto } from '@/components/common/ProfilePhoto';
import { SiteLogo } from '@/components/common/SiteLogo';
import { SocialMediaButton } from '@/components/common/SocialMediaButton';
import { SessionTimeout } from '@/components/common/SessionTimeout';
import { PageTransition } from '@/components/common/PageTransition';
import { api, getBlogSettings, getMe } from '@/lib/api';
import type { SecuritySettings, SocialMediaSettings } from '@app/types';

const SOCIAL_MEDIA_PLATFORMS: { key: Exclude<keyof SocialMediaSettings, 'customSocialLinks'>; name: string; icon: string }[] = [
  { key: 'telegramUrl', name: 'Telegram', icon: 'TG' },
  { key: 'whatsappUrl', name: 'WhatsApp', icon: 'WA' },
  { key: 'linkedinUrl', name: 'LinkedIn', icon: 'in' },
  { key: 'facebookUrl', name: 'Facebook', icon: 'f' },
  { key: 'instagramUrl', name: 'Instagram', icon: '◎' },
  { key: 'wechatUrl', name: 'WeChat', icon: '微' },
  { key: 'youtubeUrl', name: 'YouTube', icon: '▶' },
  { key: 'tiktokUrl', name: 'TikTok', icon: '♪' },
  { key: 'xUrl', name: 'X', icon: '𝕏' },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      <Suspense fallback={<DashboardHeaderLoading />}>
        <DashboardHeader />
      </Suspense>
      <main className="main">
        <div className="dashboard-content">
          <PageTransition>{children}</PageTransition>
        </div>
        <footer className="dashboard-footer">
          <span>Copyright © {new Date().getFullYear()}</span>
          <span>Gutema Wendimu Tokon 2.0</span>
        </footer>
      </main>
      <Suspense fallback={null}>
        <DashboardSessionTimeout />
      </Suspense>
    </div>
  );
}

async function DashboardHeader() {
  const [me, settings] = await Promise.all([getMe(), getBlogSettings()]);
  const links = [
    { href: '/dashboard', label: 'Overview', icon: 'overview' as const },
    { href: '/dashboard/tours', label: 'Tour', icon: 'tours' as const },
    ...(me.role === 'admin'
      ? [{ href: '/dashboard/finance', label: 'Finance', icon: 'finance' as const }]
      : []),
    { href: '/dashboard/blog/view', label: 'Blog', icon: 'blog' as const },
  ];
  const moreLinks = [
    { href: me.role === 'admin' ? '/dashboard/resources?section=resource-dashboard#resource-dashboard' : '/dashboard/resources?section=resource-home#resource-home', label: 'Inventory', icon: 'resources' as const },
    ...(me.role === 'admin' ? [{ href: '/dashboard/assets', label: 'Asset', icon: 'asset' as const }] : []),
    ...(me.role === 'admin' ? [{ href: '/dashboard/users', label: 'Users', icon: 'users' as const }] : []),
  ];
  const socialLinks = SOCIAL_MEDIA_PLATFORMS.flatMap(({ key, name, icon }) => {
    const href = settings[key];
    return href ? [{ name, icon, href }] : [];
  });
  socialLinks.push(...(settings.customSocialLinks ?? []).map(({ name, url }) => ({
    name,
    icon: name.trim().slice(0, 2).toUpperCase(),
    href: url,
  })));
  return (
    <>
      <header className="dashboard-topbar">
        <div className="dashboard-header-inner">
          <Link href="/dashboard" className="dashboard-brand" aria-label="Gutema dashboard">
            <SiteLogo className="dashboard-brand-logo" />
          </Link>
          <Nav links={links} moreLinks={moreLinks} name={me.name} role={me.role} />
          <div className="dashboard-user">
            <Link href="/dashboard" className="dashboard-user-link" aria-label="Dashboard">
              <ProfilePhoto name={me.name} src="/dashboard/profile/photo" className="dashboard-user-photo" />
            </Link>
            <span className="dashboard-user-name">{me.name}</span>
            <Link href="/logout" prefetch={false} className="dashboard-logout" aria-label="Log out" title="Log out">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10 17l5-5-5-5" />
                <path d="M15 12H3" />
                <path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5" />
              </svg>
            </Link>
          </div>
        </div>
      </header>
      {socialLinks.length > 0 && <SocialMediaButton links={socialLinks} />}
    </>
  );
}

async function DashboardSessionTimeout() {
  const sessionPolicy = await api<Pick<SecuritySettings, 'inactivityTimeoutMinutes'>>(
    '/auth/session-policy',
  );
  return (
    <SessionTimeout inactivityTimeoutMinutes={sessionPolicy.inactivityTimeoutMinutes} />
  );
}

function DashboardHeaderLoading() {
  return (
    <header className="dashboard-topbar" aria-busy="true">
      <div className="dashboard-header-inner">
        <div className="dashboard-brand" aria-hidden="true">
          <SiteLogo className="dashboard-brand-logo" />
        </div>
        <div className="h-8 w-64 animate-pulse rounded bg-[var(--line)]" />
        <div className="dashboard-user" aria-hidden="true">
          <div className="h-10 w-10 animate-pulse rounded-full bg-[var(--line)]" />
          <div className="h-4 w-24 animate-pulse rounded bg-[var(--line)]" />
        </div>
      </div>
    </header>
  );
}
