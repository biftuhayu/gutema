import type { Metadata } from 'next';
import { API_URL } from '@/lib/api';
import { Bricolage_Grotesque, Figtree } from 'next/font/google';
import { ThemeProvider } from '@/components/common/ThemeProvider';
import './globals.css';

const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display' });
const body = Figtree({ subsets: ['latin'], variable: '--font-body' });

export async function generateMetadata(): Promise<Metadata> {
  let version = 'default';
  try {
    const response = await fetch(`${API_URL}/blog/logo/version`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`Logo version request failed (${response.status}).`);
    const result = await response.json() as { version: string };
    version = encodeURIComponent(result.version);
  } catch (cause) {
    console.error('Unable to load site icon version:', cause);
  }

  return {
    title: 'Gutema',
    description: 'Tours, resources and finances in one place.',
    icons: {
      icon: [
        { url: `/favicon.ico?v=${version}`, type: 'image/x-icon', sizes: '32x32' },
        { url: `/favicon.png?v=${version}`, type: 'image/png', sizes: '180x180' },
      ],
      apple: `/apple-touch-icon.png?v=${version}`,
    },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
