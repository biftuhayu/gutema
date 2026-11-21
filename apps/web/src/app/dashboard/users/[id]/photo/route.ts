import { API_URL, getToken } from '@/lib/api';

export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const token = await getToken();
  if (!token) return new Response(null, { status: 401 });

  const { id } = await params;
  const response = await fetch(`${API_URL}/users/${encodeURIComponent(id)}/photo`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });

  return new Response(response.body, {
    status: response.status,
    headers: {
      'Content-Type': response.headers.get('Content-Type') ?? 'application/octet-stream',
      'Cache-Control': 'private, no-store',
    },
  });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const token = await getToken();
  if (!token) return Response.json({ message: 'Please sign in again.' }, { status: 401 });

  const { id } = await params;
  const form = await request.formData();
  const response = await fetch(`${API_URL}/users/${encodeURIComponent(id)}/photo`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
    cache: 'no-store',
  });

  return new Response(response.body, {
    status: response.status,
    headers: { 'Content-Type': response.headers.get('Content-Type') ?? 'application/json' },
  });
}
