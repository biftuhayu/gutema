'use server';

import { cookies } from 'next/headers';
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

  const { accessToken } = await res.json();
  (await cookies()).set(TOKEN_COOKIE, accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 8,
  });
  redirect('/dashboard');
}
