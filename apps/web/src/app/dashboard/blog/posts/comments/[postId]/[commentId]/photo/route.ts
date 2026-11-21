import { API_URL, getToken } from '@/lib/api';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ postId: string; commentId: string }> },
) {
  const { postId, commentId } = await params;
  if (!/^[1-9]\d*$/.test(postId) || !/^[1-9]\d*$/.test(commentId)) {
    return Response.json({ message: 'Invalid photo reply.' }, { status: 400 });
  }

  const token = await getToken();
  if (!token) return Response.json({ message: 'Please sign in again.' }, { status: 401 });

  let response: Response;
  try {
    response = await fetch(`${API_URL}/posts/${postId}/comments/${commentId}/photo`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
  } catch (error) {
    console.error('Unable to load blog photo reply:', error);
    return Response.json({ message: 'Unable to load this photo reply.' }, { status: 502 });
  }

  return new Response(response.body, {
    status: response.status,
    headers: {
      'Content-Type': response.headers.get('Content-Type') ?? 'application/octet-stream',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
