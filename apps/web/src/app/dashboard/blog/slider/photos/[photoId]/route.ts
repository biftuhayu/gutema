import { API_URL, getToken } from '@/lib/api';

async function proxy(request: Request, photoId: string, method: 'PATCH' | 'DELETE') {
  const token = await getToken();
  if (!token) return Response.json({ message: 'Please sign in again.' }, { status: 401 });
  const legacyMatch = /^legacy-([1-9]\d*)$/.exec(photoId);
  const photoMatch = /^photo-([1-9]\d*)$/.exec(photoId);
  const numericPhotoMatch = /^[1-9]\d*$/.test(photoId) ? photoId : null;
  if (!legacyMatch && !photoMatch && !numericPhotoMatch) {
    return Response.json({ message: 'Invalid photo.' }, { status: 400 });
  }

  const apiPath = legacyMatch
    ? `/posts/slider/legacy/${legacyMatch[1]}`
    : `/posts/slider-photos/${photoMatch?.[1] ?? numericPhotoMatch}`;
  const response = await fetch(`${API_URL}${apiPath}`, {
    method,
    headers: {
      Authorization: ['Bearer', token].join(' '),
      ...(method === 'PATCH' ? { 'Content-Type': 'application/json' } : {}),
    },
    body: method === 'PATCH' ? await request.text() : undefined,
    cache: 'no-store',
  });
  return new Response(response.body, {
    status: response.status,
    headers: { 'Content-Type': response.headers.get('Content-Type') ?? 'application/json' },
  });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ photoId: string }> }) {
  const { photoId } = await params;
  return proxy(request, photoId, 'PATCH');
}

export async function DELETE(request: Request, { params }: { params: Promise<{ photoId: string }> }) {
  const { photoId } = await params;
  return proxy(request, photoId, 'DELETE');
}
