import { cookies } from 'next/headers';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import type { BlogSettings, Me } from '@app/types';

export const API_URL = process.env.API_URL ?? 'http://localhost:4000/api';
export const TOKEN_COOKIE = 'gutema_token';

export async function getToken() {
  return (await cookies()).get(TOKEN_COOKIE)?.value;
}

/** Server-side call to the NestJS API. Sends the login token when there is one. */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  if (res.status === 401 && token) redirect('/logout'); // expired or deactivated: clear cookie and sign in again
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    if (res.status === 403 && body?.code === 'PASSWORD_CHANGE_REQUIRED') {
      redirect('/?passwordChange=required');
    }
    const msg = Array.isArray(body?.message) ? body.message.join(', ') : body?.message;
    throw new Error(msg ?? `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export const getMe = cache(() => api<Me>('/auth/me'));
export const getBlogSettings = cache(() => api<BlogSettings>('/blog/settings'));

export { money } from "./money";
