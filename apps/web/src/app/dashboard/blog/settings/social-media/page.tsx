import { redirect } from 'next/navigation';
import { ActionForm } from '@/components/common/ActionForm';
import { BlogSettingsTabs } from '@/components/blog/BlogSettingsTabs';
import { api, getMe } from '@/lib/api';
import type { BlogSettings } from '@app/types';
import { CustomSocialLinksEditor } from '@/components/blog/CustomSocialLinksEditor';
import { CurrentPasswordField } from '@/components/common/CurrentPasswordField';
import { DataExportMenu } from '@/components/common/DataExportMenu';
import { updateSocialMediaSettings } from '../../../actions';

const SOCIAL_LINK_FIELDS = [
  { name: 'telegramUrl', label: 'Telegram', placeholder: 'https://t.me/your_account' },
  { name: 'whatsappUrl', label: 'WhatsApp', placeholder: 'https://wa.me/15551234567' },
  { name: 'linkedinUrl', label: 'LinkedIn', placeholder: 'https://www.linkedin.com/company/your-page' },
  { name: 'facebookUrl', label: 'Facebook', placeholder: 'https://www.facebook.com/your-page' },
  { name: 'instagramUrl', label: 'Instagram', placeholder: 'https://www.instagram.com/your_account' },
  { name: 'wechatUrl', label: 'WeChat', placeholder: 'https://your-wechat-profile-link' },
  { name: 'youtubeUrl', label: 'YouTube', placeholder: 'https://www.youtube.com/@your-channel' },
  { name: 'tiktokUrl', label: 'TikTok', placeholder: 'https://www.tiktok.com/@your_account' },
  { name: 'xUrl', label: 'X (Twitter)', placeholder: 'https://x.com/your_account' },
] as const;

export default async function SocialMediaSettingsPage() {
  const me = await getMe();
  if (me.role !== 'admin') redirect('/dashboard/blog/posts');
  const settings = await api<BlogSettings>('/blog/settings');

  return (
    <div className="blog-config-settings-page">
      <header className="page-heading blog-settings-heading">
        <div>
          <p className="eyebrow">BLOG CONFIGURATION</p>
          <h1>Social media</h1>
          <p className="page-subtitle">Manage social links shown to signed-in users.</p>
        </div>
        <DataExportMenu
          className="blog-settings-export"
          title="Social media settings"
          sections={[{
            title: "Social links",
            columns: ["Platform", "URL"],
            rows: [
              ...SOCIAL_LINK_FIELDS.map(({ name, label }) => [label, settings[name] ?? ""]),
              ...(settings.customSocialLinks ?? []).map(({ name, url }) => [name, url]),
            ],
          }]}
        />
      </header>
      <BlogSettingsTabs active="social" />
      <section className="panel">
        <ActionForm
          action={updateSocialMediaSettings}
          submit="Save social media"
          resetOnSuccess={false}
          className="stack social-media-settings-form"
        >
          {SOCIAL_LINK_FIELDS.map(({ name, label, placeholder }) => (
            <label key={name}>{label}
              <input
                name={name}
                type="url"
                defaultValue={settings[name] ?? ''}
                placeholder={placeholder}
                maxLength={255}
              />
            </label>
          ))}
          <p className="meta">Add an HTTPS profile or contact link for each platform. Leave a field blank to hide that platform&apos;s button.</p>
          <CustomSocialLinksEditor links={settings.customSocialLinks ?? []} />
          <CurrentPasswordField />
        </ActionForm>
      </section>
    </div>
  );
}
