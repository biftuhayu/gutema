import { NextRequest, NextResponse } from 'next/server';
import { TOKEN_COOKIE } from '@/lib/api';

export async function GET(req: NextRequest) {
  const res = NextResponse.redirect(new URL('/login', req.url));
  res.cookies.delete(TOKEN_COOKIE);
  return res;
}
