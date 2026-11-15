import { API_URL, getToken } from '@/lib/api';
import { verifyCurrentPassword } from '@/lib/password';

export const dynamic = 'force-dynamic';
const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

export async function GET() {
  const token = await getToken();
  if (!token) return new Response(null, { status: 401 });

  const response = await fetch(`${API_URL}/auth/me/photo`, {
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

export async function POST(request: Request) {
  const token = await getToken();
  if (!token) return Response.json({ message: 'Please sign in again.' }, { status: 401 });

  const form = await request.formData();
  const photo = form.get('photo');
  if (!(photo instanceof File) || photo.size === 0) {
    return Response.json({ message: 'Choose a photo to upload.' }, { status: 400 });
  }
  if (photo.size > MAX_PHOTO_SIZE) {
    return Response.json({ message: 'Photo must be 5 MB or smaller.' }, { status: 413 });
  }
  const passwordError = await verifyCurrentPassword(form);
  if (passwordError) {
    return Response.json(
      { message: passwordError.error ?? 'Password verification failed.' },
      { status: 400 },
    );
  }

  const upload = new FormData();
  upload.append('photo', photo, photo.name);
  const response = await fetch(`${API_URL}/auth/me/photo`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: upload,
    cache: 'no-store',
  });

  return new Response(response.body, {
    status: response.status,
    headers: { 'Content-Type': response.headers.get('Content-Type') ?? 'application/json' },
  });
}
