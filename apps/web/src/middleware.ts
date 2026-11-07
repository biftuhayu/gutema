import { NextRequest, NextResponse } from 'next/server';

// Anyone can see the blog and login page; the dashboard needs a login cookie.
// (The API checks the token itself, this just avoids showing an empty shell.)
export function middleware(req: NextRequest) {
  if (!req.cookies.get('gutema_token')) {
    return NextResponse.redirect(new URL('/login', req.url));
  }
}
export const config = { matcher: ['/dashboard/:path*'] };
