import { API_URL, getToken } from '@/lib/api';

export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

function validId(value: string) {
  const id = Number(value);
  return /^\d+$/.test(value) && Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function GET(_: Request, { params }: RouteContext) {
  const id = validId((await params).id);
  if (id === null) return new Response(null, { status: 400 });

  const token = await getToken();
  if (!token) return new Response(null, { status: 401 });

  const response = await fetch(`${API_URL}/finance/savings/${id}/logo`, {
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
