import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/SiteHeader';
import { api } from '@/lib/api';
import type { Post } from '@/lib/types';

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await api<Post>(`/blog/${encodeURIComponent(slug)}`).catch(() => null);
  if (!post) notFound();
  return (
    <>
      <SiteHeader />
      <main className="public">
        <p><Link href="/">Back to all posts</Link></p>
        <article className="article">
          <h1>{post.title}</h1>
          <p className="meta">{new Date(post.createdAt).toLocaleDateString('en-GB', { dateStyle: 'long' })}{post.authorName && ` by ${post.authorName}`}</p>
          {post.content.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
        </article>
      </main>
    </>
  );
}
