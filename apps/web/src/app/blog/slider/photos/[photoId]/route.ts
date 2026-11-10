import { API_URL } from '@/lib/api';

export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params }: { params: Promise<{ photoId: string }> }) {
  const { photoId } = await params;
  if (!/^[1-9]\d*$/.test(photoId)) return new Response(null, { status: 404 });

  const response = await fetch(`${API_URL}/blog/slider/photos/${photoId}/photo`, { cache: 'no-store' });
  return new Response(response.body, {
    status: response.status,
    headers: {
      'Content-Type': response.headers.get('Content-Type') ?? 'application/octet-stream',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
