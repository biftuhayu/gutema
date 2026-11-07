import { redirect } from 'next/navigation';
import { SignInForm } from '@/components/SignInForm';
import { getToken } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function Home() {
  if (await getToken()) redirect('/dashboard');

  return (
    <main className="sign-in-page">
      <section className="sign-in-brand-panel">
        <div className="sign-in-brand">
          <span className="sign-in-logo" aria-hidden="true">G</span>
          <span>Gutema</span>
        </div>
        <div className="sign-in-intro">
          <p className="eyebrow">GUTEMA OPERATIONS</p>
          <h1>Everything your team needs to keep moving.</h1>
          <p>Manage tours, resources, finances and team updates in one place.</p>
        </div>
        <span className="sign-in-brand-footer">Tours · Resources · Finance</span>
      </section>
      <section className="sign-in-panel">
        <div className="sign-in-card">
          <p className="eyebrow">WELCOME BACK</p>
          <h2>Sign in to your account</h2>
          <p className="sign-in-copy">Use your account username and password to continue.</p>
          <SignInForm />
        </div>
        <footer className="sign-in-footer">Secure workspace for admins and operators</footer>
      </section>
    </main>
  );
}
