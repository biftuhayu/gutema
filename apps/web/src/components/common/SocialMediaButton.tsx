'use client';

import { useEffect, useState } from 'react';
import type { SimpleIcon } from 'simple-icons';
import {
  siFacebook,
  siInstagram,
  siTiktok,
  siTelegram,
  siWhatsapp,
  siWechat,
  siX,
  siYoutube,
} from 'simple-icons';

type SocialLink = { name: string; icon: string; href: string };

const PLATFORM_ICONS: Record<string, SimpleIcon> = {
  Facebook: siFacebook,
  Instagram: siInstagram,
  TikTok: siTiktok,
  Telegram: siTelegram,
  WhatsApp: siWhatsapp,
  WeChat: siWechat,
  X: siX,
  YouTube: siYoutube,
};

function PlatformIcon({ name, fallback }: { name: string; fallback: string }) {
  if (name === 'LinkedIn') {
    return (
      <svg width="40" height="40" viewBox="0 0 24 24" fill="#0A66C2" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
        <path d="M5 9h3v10H5zm1.5-5a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5ZM10 9h2.9v1.4h.04A3.2 3.2 0 0 1 15.8 8.8c3.1 0 3.7 2 3.7 4.5V19h-3v-5.05c0-1.2-.02-2.75-1.68-2.75-1.68 0-1.94 1.3-1.94 2.66V19H10V9Z" />
      </svg>
    );
  }
  const icon = PLATFORM_ICONS[name];
  if (!icon) return <span className="grid h-14 w-14 shrink-0 place-items-center text-xl font-bold text-primary" aria-hidden="true">{fallback}</span>;
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" fill={`#${icon.hex}`} style={{ display: 'block', flexShrink: 0, overflow: 'visible' }} aria-hidden="true">
      <path d={icon.path} />
    </svg>
  );
}

export function SocialMediaButton({ links }: { links: SocialLink[] }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [open]);

  return (
    <div className="fixed bottom-6 right-6 z-[110] max-[760px]:bottom-4 max-[760px]:right-4">
      {open && (
        <>
          <button
            className="fixed inset-0 z-0 h-full w-full border-0 bg-slate-900/20"
            type="button"
            aria-label="Close social media menu"
            onClick={() => setOpen(false)}
          />
          <section
            id="social-chat-panel"
            className="absolute bottom-[calc(100%+1rem)] right-0 z-10 w-[min(24rem,calc(100vw-2rem))] rounded-3xl border border-slate-200 bg-surface px-6 py-5 text-ink shadow-[0_18px_50px_rgb(22_36_43_/_18%)] max-[760px]:bottom-[calc(100%+0.8rem)] max-[760px]:px-[1.15rem] max-[760px]:py-4"
            aria-label="Chat via"
          >
            <header className="mb-4 flex items-center justify-between gap-4">
              <h2 className="m-0 text-lg font-semibold">Chat via</h2>
              <button
                className="grid h-8 w-8 place-items-center rounded-full border-0 bg-transparent p-1 text-muted hover:bg-primary/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-500"
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat menu"
              >
                <svg className="h-full w-full fill-none stroke-current stroke-2 stroke-linecap-round" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>
            </header>
            <nav className="grid max-h-[min(60vh,26rem)] gap-2.5 overflow-y-auto" aria-label="Social media links">
              {links.map(({ name, icon, href }) => (
                <a
                  className="flex min-h-[4.5rem] items-center gap-4 rounded-xl p-1.5 text-[1.05rem] text-ink no-underline transition-colors hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-500"
                  key={`${name}-${href}`}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <PlatformIcon name={name} fallback={icon} />
                  <span>{name}</span>
                </a>
              ))}
            </nav>
          </section>
        </>
      )}
      <button
        className="relative z-10 grid size-14 place-items-center rounded-full border-2 border-white/80 bg-[var(--button-bg)] p-2 text-[var(--primary-ink)] shadow-[0_6px_20px_rgb(22_36_43_/_18%)] transition hover:-translate-y-0.5 hover:bg-[var(--button-hover)] hover:shadow-[0_10px_26px_rgb(22_36_43_/_24%)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--button-bg)] max-[760px]:size-12"
        type="button"
        aria-label={open ? 'Close social media menu' : 'Open social media menu'}
        aria-expanded={open}
        aria-controls="social-chat-panel"
        onClick={() => setOpen((current) => !current)}
      >
        {open ? (
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ position: 'absolute', top: '50%', left: '50%', display: 'block', transform: 'translate(-50%, -50%)' }} aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        ) : (
          <svg
            width="30"
            height="30"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ position: 'absolute', top: '50%', left: '50%', display: 'block', transform: 'translate(-50%, -50%)' }}
            aria-hidden="true"
          >
            <path d="M5 4.5h11.5A3.5 3.5 0 0 1 20 8v7a3.5 3.5 0 0 1-3.5 3.5H13l-4.5 3v-3H5A3.5 3.5 0 0 1 1.5 15V8A3.5 3.5 0 0 1 5 4.5Z" />
            <path d="M8 9.5h6M8 13h4" />
          </svg>
        )}
      </button>
    </div>
  );
}
