import { API_URL, getToken } from '@/lib/api';
import { revalidateTag } from 'next/cache';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const MAX_LOGO_SIZE = 5 * 1024 * 1024;

export async function POST(request: Request) {
  const token = await getToken();
  if (!token) return Response.json({ message: 'Please sign in again.' }, { status: 401 });

  const contentType = request.headers.get('content-type');
  if (!contentType?.toLowerCase().startsWith('multipart/form-data;')) {
    return Response.json({ message: 'Choose a logo image to upload.' }, { status: 400 });
  }
  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > MAX_LOGO_SIZE + 1024 * 1024) {
    return Response.json({ message: 'Logo image must be 5 MB or smaller.' }, { status: 413 });
  }

  const formData = await request.formData();
  const logo = formData.get('logo');
  const favicon = formData.get('favicon');
  const selectedLogo = logo instanceof File ? logo : favicon;
  if (!(selectedLogo instanceof File) || selectedLogo.size === 0) {
    return Response.json({ message: 'Choose a logo image to upload.' }, { status: 400 });
  }
  if (selectedLogo.size > MAX_LOGO_SIZE) {
    return Response.json({ message: 'Logo image must be 5 MB or smaller.' }, { status: 413 });
  }

  const upload = new FormData();
  if (logo instanceof File) upload.append('logo', logo, logo.name);
  if (favicon instanceof File) upload.append('favicon', favicon, favicon.name);
  const appleIcon = formData.get('appleIcon');
  if (appleIcon instanceof File) upload.append('appleIcon', appleIcon, appleIcon.name);
  try {
    const response = await fetch(`${API_URL}/posts/logo`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: upload,
      cache: 'no-store',
      signal: AbortSignal.timeout(30_000),
    });
    if (response.ok) {
      revalidateTag('site-logo-version');
      if (!(favicon instanceof File)) {
        return Response.json(
          { message: 'Logo was saved, but the project favicon could not be updated.' },
          { status: 500 },
        );
      }
      try {
        const publicDirectory = join(process.cwd(), 'public');
        await mkdir(publicDirectory, { recursive: true });
        await writeFile(join(publicDirectory, 'favicon.ico'), Buffer.from(await favicon.arrayBuffer()));
      } catch (cause) {
        console.error('Unable to write public favicon after logo upload:', cause);
        return Response.json(
          { message: 'Logo was saved, but apps/web/public/favicon.ico could not be updated. Check the web server write permissions.' },
          { status: 500 },
        );
      }
    }
    return new Response(response.body, {
      status: response.status,
      headers: { 'Content-Type': response.headers.get('Content-Type') ?? 'application/json' },
    });
  } catch (cause) {
    const timedOut = cause instanceof DOMException && cause.name === 'TimeoutError';
    if (!timedOut) console.error('Unable to forward site logo upload:', cause);
    return Response.json(
      { message: timedOut ? 'Logo upload timed out before the server confirmed it.' : 'Logo upload could not reach the API.' },
      { status: timedOut ? 504 : 502 },
    );
  }
}
