import { redirect } from 'next/navigation';
import { SliderPhotosManager } from '@/components/SliderPhotosManager';
import { SliderAdminTabs } from '@/components/SliderAdminTabs';
import { api, getMe } from '@/lib/api';
import type { SliderPhoto } from '@/lib/types';

export default async function BlogSliderPage() {
  const me = await getMe();
  if (me.role !== 'admin') redirect('/dashboard/blog/posts');

  const slides = await api<SliderPhoto[]>('/blog/slider');

  return (
    <>
      <header className="page-heading">
        <div>
          <p className="eyebrow">SIGN-IN PHOTOS</p>
          <h1>Photo slides</h1>
          <p className="page-subtitle">Manage the photos that rotate on the sign-in page.</p>
        </div>
      </header>
      <SliderAdminTabs active="photos" />
      <section className="panel">
        <SliderPhotosManager slides={slides} />
      </section>
    </>
  );
}
