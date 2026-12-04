import Link from 'next/link';
import { BlogSlider } from '@/components/blog/BlogSlider';
import { api, getMe } from '@/lib/api';
import type { SliderPhoto } from '@app/types';

export default async function Overview() {
  const [me, slides] = await Promise.all([
    getMe(),
    api<SliderPhoto[]>('/blog/slider?audience=dashboard').catch((error: unknown) => {
      console.error('Unable to load dashboard featured photos:', error);
      return [];
    }),
  ]);

  return slides.length > 0 ? (
    <BlogSlider slides={slides} />
  ) : (
    <section className="panel dashboard-slider-empty">
      <div>
        <p className="eyebrow">DASHBOARD SLIDESHOW</p>
        <h2>Featured photos</h2>
        <p>No dashboard slides yet. Add photos to create an internal slideshow.</p>
      </div>
      {me.role === 'admin' && (
        <Link className="action-link" href="/dashboard/blog/slider/dashboard">
          Manage dashboard slides
        </Link>
      )}
    </section>
  );
}
