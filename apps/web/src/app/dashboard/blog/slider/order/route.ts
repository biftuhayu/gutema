import { API_URL, getToken } from '@/lib/api';

export async function PATCH(request: Request) {
  const token = await getToken();
  if (!token) return Response.json({ message: 'Please sign in again.' }, { status: 401 });

  const response = await fetch(`${API_URL}/posts/slider-order`, {
    method: 'PATCH',
    headers: {
      Authorization: ['Bearer', token].join(' '),
      'Content-Type': 'application/json',
    },
    body: await request.text(),
    cache: 'no-store',
  });
  return new Response(response.body, {
    status: response.status,
    headers: { 'Content-Type': response.headers.get('Content-Type') ?? 'application/json' },
  });
}
