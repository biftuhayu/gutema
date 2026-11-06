import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import { api } from '@/lib/api';
import type { Post } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const posts = await api<Post[]>('/blog').catch(() => [] as Post[]);
  return (
    <>
      <SiteHeader />
      <main className="public">
        <h1>News and travel notes</h1>
        <p className="meta">Updates from our tour team.</p>
        {posts.length === 0 && <p className="empty">No posts yet. Sign in to publish the first one.</p>}
        {posts.map((p) => (
          <article key={p.id} className="entry">
            <h2><Link href={`/blog/${p.slug}`}>{p.title}</Link></h2>
            <p className="meta">{new Date(p.createdAt).toLocaleDateString('en-GB', { dateStyle: 'long' })}{p.authorName && ` by ${p.authorName}`}</p>
            {p.excerpt && <p>{p.excerpt}</p>}
          </article>
        ))}
      </main>
    </>
  );
}
