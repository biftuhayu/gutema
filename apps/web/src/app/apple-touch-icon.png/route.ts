import { API_URL } from '@/lib/api';

export const dynamic = 'force-dynamic';

export async function GET() {
  const response = await fetch(`${API_URL}/blog/apple-touch-icon.png`, { cache: 'no-store' });
  return new Response(response.body, {
    status: response.status,
    headers: {
      'Content-Type': response.headers.get('Content-Type') ?? 'image/png',
      'Cache-Control': 'no-cache, must-revalidate',
    },
  });
}
