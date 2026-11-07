import Link from 'next/link';
import { notFound } from 'next/navigation';
import { api } from '@/lib/api';
import type { Post } from '@/lib/types';

export default async function DashboardBlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await api<Post>(`/blog/${encodeURIComponent(slug)}`).catch(() => null);
  if (!post) notFound();

  return (
    <article className="panel article blog-reading-panel">
      <p><Link href="/dashboard/blog/view">Back to Blog view</Link></p>
      <p className="eyebrow">{new Date(post.createdAt).toLocaleDateString('en-GB', { dateStyle: 'long' })}{post.authorName && ` · ${post.authorName}`}</p>
      <h1>{post.title}</h1>
      {post.content.split(/\n{2,}/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
    </article>
  );
}
