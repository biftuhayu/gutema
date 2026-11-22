import Link from 'next/link';
import { getToken } from '@/lib/api';
import { SiteLogo } from './SiteLogo';

export async function SiteHeader() {
  const signedIn = !!(await getToken());
  return (
    <header className="site-head">
      <Link href="/" className="brand"><SiteLogo className="site-brand-logo" />Gutema</Link>
      <Link href={signedIn ? '/dashboard' : '/'}>{signedIn ? 'Open dashboard' : 'Sign in'}</Link>
    </header>
  );
}
