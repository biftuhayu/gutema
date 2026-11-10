import { redirect } from 'next/navigation';
import { LogoManager } from '@/components/LogoManager';
import { SliderAdminTabs } from '@/components/SliderAdminTabs';
import { getMe } from '@/lib/api';

export default async function SliderLogoPage() {
  const me = await getMe();
  if (me.role !== 'admin') redirect('/dashboard/blog/posts');

  return (
    <>
      <header className="page-heading">
        <div>
          <p className="eyebrow">SIGN-IN PHOTOS</p>
          <h1>Browser logo</h1>
          <p className="page-subtitle">Upload the image shown as the icon in the browser tab.</p>
        </div>
      </header>
      <SliderAdminTabs active="logo" />
      <section className="panel">
        <LogoManager />
      </section>
    </>
  );
}
