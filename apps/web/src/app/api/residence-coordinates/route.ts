import { NextRequest, NextResponse } from 'next/server';
import { API_URL, getToken } from '@/lib/api';
import { forwardJsonResponse } from '@/lib/proxy-json';

function residenceCoordinatesUrl(request: NextRequest) {
  const userId = request.nextUrl.searchParams.get('userId');
  return userId
    ? `${API_URL}/residence-coordinates/${encodeURIComponent(userId)}`
    : `${API_URL}/residence-coordinates`;
}

export async function GET(request: NextRequest) {
  const token = await getToken();
  if (!token) return NextResponse.json({ message: 'Sign in required.' }, { status: 401 });

  const response = await fetch(residenceCoordinatesUrl(request), {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  return forwardJsonResponse(response, 'Residence coordinates service');
}

export async function PUT(request: NextRequest) {
  const token = await getToken();
  if (!token) return NextResponse.json({ message: 'Sign in required.' }, { status: 401 });

  const response = await fetch(residenceCoordinatesUrl(request), {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: await request.text(),
    cache: 'no-store',
  });
  return forwardJsonResponse(response, 'Residence coordinates service');
}
