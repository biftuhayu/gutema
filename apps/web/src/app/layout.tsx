import type { Metadata } from 'next';
import { API_URL } from '@/lib/api';
import { ThemeProvider } from '@/components/common/ThemeProvider';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  let version = 'default';
  try {
    const response = await fetch(`${API_URL}/blog/logo/version`, {
      next: { revalidate: 300, tags: ['site-logo-version'] },
    });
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
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Caveat:wght@400..700&family=Dancing+Script:wght@400..700&family=Inter:wght@100..900&family=Lora:wght@400..700&family=Manrope:wght@200..800&family=Merriweather:wght@400;700&family=Oswald:wght@400..700&family=Pacifico&family=Patrick+Hand&family=Roboto:wght@400;500;700&family=UnifrakturCook:wght@700&family=UnifrakturMaguntia&display=swap"
        />
      </head>
      <body className="isolate min-h-dvh bg-[var(--bg)]">
        <ThemeProvider>
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,var(--decoration-dot)_1.5px,transparent_0)] [background-size:24px_24px]" />
            <div className="absolute -left-40 -top-56 size-[34rem] rounded-full bg-indigo-400/10 blur-3xl" />
            <div className="absolute -right-40 top-[18%] size-[30rem] rounded-full bg-cyan-300/10 blur-3xl" />
            <div className="absolute -bottom-64 left-1/3 size-[36rem] rounded-full bg-violet-400/10 blur-3xl" />
          </div>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
