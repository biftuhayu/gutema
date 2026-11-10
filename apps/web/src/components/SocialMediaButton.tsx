'use client';

import { useEffect, useState } from 'react';

type SocialLink = { name: string; icon: string; href: string };

function PlatformIcon({ name, fallback }: { name: string; fallback: string }) {
  if (name === 'WhatsApp') {
    return (
      <svg className="h-8 w-8 fill-none stroke-current stroke-[1.8] stroke-linecap-round stroke-linejoin-round" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M7 6.5h15a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-5l-5 4v-4H7a4 4 0 0 1-4-4v-8a4 4 0 0 1 4-4Z" />
        <path d="M11 12h10M11 16h7" />
      </svg>
    );
  }
  if (name === 'Telegram') {
    return (
      <svg className="h-8 w-8 fill-none stroke-current stroke-[1.8] stroke-linecap-round stroke-linejoin-round" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M12.5 19.5 20 12m-9.5 5.5-2.2-.8a1.8 1.8 0 0 1 0-3.4l9.9-4.1a1.8 1.8 0 0 1 2.4 2.3l-4.1 10a1.8 1.8 0 0 1-3.4 0l-.8-2.2-2.2-.8Z" />
      </svg>
    );
  }
  return <span aria-hidden="true">{fallback}</span>;
}

function platformIconColor(name: string) {
  switch (name) {
    case 'WhatsApp':
    case 'WeChat':
      return 'bg-green-500';
    case 'LinkedIn':
      return 'bg-sky-700';
    case 'Facebook':
      return 'bg-blue-600';
    case 'Instagram':
      return 'bg-pink-600';
    case 'YouTube':
      return 'bg-red-600';
    case 'TikTok':
    case 'X':
      return 'bg-neutral-950';
    default:
      return 'bg-sky-500';
  }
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
    <div className="fixed bottom-5 right-6 z-50 max-[760px]:bottom-4 max-[760px]:right-4">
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
                className="grid h-8 w-8 place-items-center rounded-full border-0 bg-transparent p-1 text-muted hover:bg-primary/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#22a879]"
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
                  className="flex min-h-[4.5rem] items-center gap-4 rounded-xl p-1.5 text-[1.05rem] text-ink no-underline transition-colors hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#22a879]"
                  key={`${name}-${href}`}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-full text-base font-bold text-white ${platformIconColor(name)}`}>
                    <PlatformIcon name={name} fallback={icon} />
                  </span>
                  <span>{name}</span>
                </a>
              ))}
            </nav>
          </section>
        </>
      )}
      <button
        className="relative z-10 grid h-[5.25rem] w-[5.25rem] place-items-center rounded-full border-[3px] border-[#b4d9cd] bg-[#22a879] p-[.55rem] text-white shadow-[0_10px_28px_rgb(22_36_43_/_22%)] transition hover:-translate-y-[3px] hover:shadow-[0_14px_32px_rgb(22_36_43_/_28%)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#22a879] max-[760px]:h-[4.5rem] max-[760px]:w-[4.5rem]"
        type="button"
        aria-label={open ? 'Close social media menu' : 'Open social media menu'}
        aria-expanded={open}
        aria-controls="social-chat-panel"
        onClick={() => setOpen((current) => !current)}
      >
        {open ? (
          <svg className="h-full w-full rounded-full border-[3px] border-white p-3 fill-none stroke-current stroke-2 stroke-linecap-round" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        ) : (
          <svg className="h-full w-full rounded-full border-[3px] border-white p-3 fill-none stroke-current stroke-[1.8] stroke-linecap-round stroke-linejoin-round" viewBox="0 0 32 32" aria-hidden="true">
            <path d="M7 6.5h15a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-5l-5 4v-4H7a4 4 0 0 1-4-4v-8a4 4 0 0 1 4-4Z" />
            <path d="M11 12h10M11 16h7" />
          </svg>
        )}
      </button>
    </div>
  );
}
