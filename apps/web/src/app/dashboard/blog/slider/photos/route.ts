import { API_URL, getToken } from '@/lib/api';

const MAX_REQUEST_SIZE = 13 * 1024 * 1024;

export async function POST(request: Request) {
  const token = await getToken();
  if (!token) return Response.json({ message: 'Please sign in again.' }, { status: 401 });

  const contentType = request.headers.get('content-type');
  if (!contentType?.toLowerCase().startsWith('multipart/form-data;')) {
    return Response.json({ message: 'Choose at least one photo to upload.' }, { status: 400 });
  }
  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_SIZE) {
    return Response.json({ message: 'Photos must total 12 MB or less per upload.' }, { status: 413 });
  }

  try {
    const formData = await request.formData();
    const response = await fetch(`${API_URL}/posts/slider-photos`, {
      method: 'POST',
      headers: { Authorization: ['Bearer', token].join(' ') },
      body: formData,
      cache: 'no-store',
      signal: AbortSignal.timeout(120_000),
    });
    return new Response(response.body, {
      status: response.status,
      headers: { 'Content-Type': response.headers.get('Content-Type') ?? 'application/json' },
    });
  } catch (cause) {
    const timedOut = cause instanceof DOMException && cause.name === 'TimeoutError';
    if (!timedOut) console.error('Unable to forward independent slider photo upload:', cause);
    return Response.json(
      { message: timedOut ? 'Photo upload timed out before the server confirmed it.' : 'Photo upload could not reach the API.' },
      { status: timedOut ? 504 : 502 },
    );
  }
}
