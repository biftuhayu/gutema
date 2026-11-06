import Link from 'next/link';
import { getToken } from '@/lib/api';

export async function SiteHeader() {
  const signedIn = !!(await getToken());
  return (
    <header className="site-head">
      <Link href="/" className="brand">TourDesk</Link>
      <Link href={signedIn ? '/dashboard' : '/login'}>{signedIn ? 'Open dashboard' : 'Sign in'}</Link>
    </header>
  );
}
