import { redirect } from 'next/navigation';
import { ChangePasswordDialog } from '@/components/users/ChangePasswordDialog';
import { SignInForm } from '@/components/users/SignInForm';
import { SignInMarquee } from '@/components/users/SignInMarquee';
import { api, getToken } from '@/lib/api';
import type { SecuritySettings, SliderPhoto } from '@app/types';

export const dynamic = 'force-dynamic';

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ passwordChange?: string | string[] }>;
}) {
  const params = await searchParams;
  const showPasswordChange = params.passwordChange === 'required';
  const token = await getToken();
  if (token && !showPasswordChange) redirect('/dashboard');
  if (!token && showPasswordChange) redirect('/');

  const slidesPromise = showPasswordChange
    ? Promise.resolve<SliderPhoto[]>([])
    : api<SliderPhoto[]>('/blog/slider').catch((error: unknown) => {
        console.error('Unable to load sign-in featured stories:', error);
        return [];
      });
  const [slides, passwordPolicy] = await Promise.all([
    slidesPromise,
    showPasswordChange
      ? api<Pick<SecuritySettings, 'minimumPasswordLength'>>('/auth/password-policy')
      : Promise.resolve(undefined),
  ]);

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
          <SignInForm initialExpanded={showPasswordChange} />
        </div>
      </section>
      {showPasswordChange && passwordPolicy && (
        <ChangePasswordDialog minimumPasswordLength={passwordPolicy.minimumPasswordLength} />
      )}
    </main>
  );
}
