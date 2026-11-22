import { redirect } from 'next/navigation';
import { SignInForm } from '@/components/users/SignInForm';
import { SignInMarquee } from '@/components/users/SignInMarquee';
import { api, getToken } from '@/lib/api';
import type { SliderPhoto } from '@app/types';

export const dynamic = 'force-dynamic';

export default async function Home() {
  if (await getToken()) redirect('/dashboard');
  const slides = await api<SliderPhoto[]>('/blog/slider').catch((error: unknown) => {
    console.error('Unable to load sign-in featured stories:', error);
    return [];
  });

  return (
    <main className="sign-in-page">
      <section className="sign-in-brand-panel">
        {slides.length > 0
          ? <SignInMarquee slides={slides} />
          : <p className="sign-in-empty-slides">No slide photos yet.</p>}
      </section>
      <section className="sign-in-panel">
        <div className="sign-in-site-logo">
          <img src="/favicon.ico" alt="Gutema logo" />
        </div>
        <div className="sign-in-card">
          <h2>Sign in</h2>
          <SignInForm />
        </div>
      </section>
    </main>
  );
}
