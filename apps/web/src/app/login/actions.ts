'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { API_URL, TOKEN_COOKIE } from '@/lib/api';

export async function login(_: { error?: string } | undefined, f: FormData) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: f.get('email'), password: f.get('password') }),
  }).catch(() => null);

  if (!res) return { error: 'Cannot reach the server. Try again in a moment.' };
  if (!res.ok) {
    if (res.status === 429) {
      const body = await res.json().catch(() => null);
      return {
        error: typeof body?.message === 'string'
          ? body.message
          : 'The maximum number of active browser sessions has been reached.',
      };
    }
    return { error: 'Email or password is incorrect.' };
  }

  const { accessToken, passwordChangeRequired } = await res.json();
  const requestHeaders = await headers();
  const forwardedProto = requestHeaders.get('x-forwarded-proto')?.split(',')[0].trim();
  const origin = requestHeaders.get('origin');
  const host = (requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host') ?? '')
    .split(',')[0]
    .trim();
  const isLocalhost = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host);
  const secureCookie = forwardedProto
    ? forwardedProto === 'https'
    : origin
      ? origin.startsWith('https://')
      : process.env.NODE_ENV === 'production' && !isLocalhost;
  (await cookies()).set(TOKEN_COOKIE, accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: secureCookie,
    path: '/',
    maxAge: 60 * 60 * 8,
  });
  redirect(passwordChangeRequired ? '/?passwordChange=required' : '/dashboard');
}
