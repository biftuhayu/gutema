import { NextRequest, NextResponse } from 'next/server';
import { API_URL, getToken, TOKEN_COOKIE } from '@/lib/api';

export async function GET(req: NextRequest) {
  const token = await getToken();
  if (token) {
    try {
      const response = await fetch(`${API_URL}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (!response.ok) {
        console.error(`Unable to revoke session during logout (${response.status}).`);
      }
    } catch (error) {
      console.error('Unable to revoke session during logout:', error);
    }
  }
  const res = NextResponse.redirect(new URL('/', req.url));
  res.cookies.delete(TOKEN_COOKIE);
  return res;
}
