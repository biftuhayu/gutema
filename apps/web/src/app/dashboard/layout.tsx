import Link from 'next/link';
import { Nav } from '@/components/common/Nav';
import { ProfilePhoto } from '@/components/common/ProfilePhoto';
import { SiteLogo } from '@/components/common/SiteLogo';
import { SocialMediaButton } from '@/components/common/SocialMediaButton';
import { SessionTimeout } from '@/components/common/SessionTimeout';
import { api, getMe } from '@/lib/api';
import type { BlogSettings, SecuritySettings, SocialMediaSettings } from '@app/types';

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

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [me, settings, sessionPolicy] = await Promise.all([
    getMe(),
    api<BlogSettings>('/blog/settings'),
    api<Pick<SecuritySettings, 'inactivityTimeoutMinutes'>>('/auth/session-policy'),
  ]);
  const links = [
    { href: '/dashboard', label: 'Overview', icon: 'overview' as const },
    { href: '/dashboard/tours', label: 'Business Ideas', icon: 'tours' as const },
    { href: '/dashboard/finance', label: 'Transactions', icon: 'finance' as const },
  ];
  const moreLinks = [
    { href: me.role === 'admin' ? '/dashboard/resources#resource-dashboard' : '/dashboard/resources#resource-home', label: 'Inventory', icon: 'resources' as const },
    { href: '/dashboard/blog/view', label: 'Blog', icon: 'blog' as const },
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
    <div className="shell">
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
            <span>{me.name}</span>
          </div>
        </div>
      </header>
      <main className="main">
        <div className="dashboard-content">{children}</div>
        <footer className="dashboard-footer">
          <span>Copyright © {new Date().getFullYear()}</span>
          <span>Gutema Wendimu Tokon</span>
        </footer>
      </main>
      {socialLinks.length > 0 && <SocialMediaButton links={socialLinks} />}
      <SessionTimeout inactivityTimeoutMinutes={sessionPolicy.inactivityTimeoutMinutes} />
    </div>
  );
}
