import { redirect } from 'next/navigation';
import { ActionForm } from '@/components/common/ActionForm';
import { api, getMe } from '@/lib/api';
import type { BlogSettings } from '@app/types';
import { BlogSettingsTabs } from '@/components/blog/BlogSettingsTabs';
import { CurrentPasswordField } from '@/components/common/CurrentPasswordField';
import { DataExportMenu } from '@/components/common/DataExportMenu';
import { updateBlogSettings } from '../../actions';

export default async function BlogSettingsPage() {
  const me = await getMe();
  if (me.role !== 'admin') redirect('/dashboard/blog/posts');
  const settings = await api<BlogSettings>('/blog/settings');

  return (
    <>
      <header className="page-heading blog-settings-heading">
        <div>
          <p className="eyebrow">BLOG CONFIGURATION</p>
          <h1>Blog settings</h1>
          <p className="page-subtitle">Change the title and description shown above published posts.</p>
        </div>
        <DataExportMenu
          className="blog-settings-export"
          title="Blog settings"
          sections={[{
            title: "Blog details",
            columns: ["Title", "Description"],
            rows: [[settings.title, settings.description]],
          }]}
        />
      </header>
      <BlogSettingsTabs active="blog" />
      <section className="panel">
        <ActionForm
          action={updateBlogSettings}
          submit="Save settings"
          resetOnSuccess={false}
          className="stack blog-settings-form"
        >
          <label>Blog title
            <input name="title" defaultValue={settings.title} maxLength={120} required />
          </label>
          <label>Blog description
            <textarea name="description" defaultValue={settings.description} maxLength={500} />
          </label>
          <CurrentPasswordField />
        </ActionForm>
      </section>
    </>
  );
}
