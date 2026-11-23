import type { Metadata } from 'next';
import { API_URL } from '@/lib/api';
import {
  Bebas_Neue,
  Caveat,
  Dancing_Script,
  Inter,
  Lora,
  Manrope,
  Merriweather,
  Oswald,
  Pacifico,
  Patrick_Hand,
  Roboto,
  UnifrakturCook,
  UnifrakturMaguntia,
} from 'next/font/google';
import { ThemeProvider } from '@/components/common/ThemeProvider';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope' });
const roboto = Roboto({ weight: ['400', '500', '700'], subsets: ['latin'], variable: '--font-roboto', preload: false });
const lora = Lora({ weight: ['400', '500', '600', '700'], subsets: ['latin'], variable: '--font-lora', preload: false });
const merriweather = Merriweather({ weight: ['400', '700'], subsets: ['latin'], variable: '--font-merriweather', preload: false });
const dancingScript = Dancing_Script({ weight: ['400', '500', '600', '700'], subsets: ['latin'], variable: '--font-dancing-script', preload: false });
const pacifico = Pacifico({ weight: '400', subsets: ['latin'], variable: '--font-pacifico', preload: false });
const caveat = Caveat({ weight: ['400', '500', '600', '700'], subsets: ['latin'], variable: '--font-caveat', preload: false });
const patrickHand = Patrick_Hand({ weight: '400', subsets: ['latin'], variable: '--font-patrick-hand', preload: false });
const oswald = Oswald({ weight: ['400', '500', '600', '700'], subsets: ['latin'], variable: '--font-oswald', preload: false });
const bebasNeue = Bebas_Neue({ weight: '400', subsets: ['latin'], variable: '--font-bebas-neue', preload: false });
const unifrakturCook = UnifrakturCook({ weight: '700', subsets: ['latin'], variable: '--font-unifraktur-cook', preload: false });
const unifrakturMaguntia = UnifrakturMaguntia({ weight: '400', subsets: ['latin'], variable: '--font-unifraktur-maguntia', preload: false });
const fontVariables = [
  inter,
  manrope,
  roboto,
  lora,
  merriweather,
  dancingScript,
  pacifico,
  caveat,
  patrickHand,
  oswald,
  bebasNeue,
  unifrakturCook,
  unifrakturMaguntia,
].map((font) => font.variable).join(' ');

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
    <html lang="en" className={fontVariables}>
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
