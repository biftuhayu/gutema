import Link from 'next/link';
import { BlogSlider } from '@/components/BlogSlider';
import { api } from '@/lib/api';
import type { BlogSettings, Post, SliderPhoto } from '@/lib/types';

export default async function BlogViewPage() {
  const [settings, posts, slides] = await Promise.all([
    api<BlogSettings>('/blog/settings'),
    api<Post[]>('/blog'),
    api<SliderPhoto[]>('/blog/slider'),
  ]);

  return (
    <>
      <header className="page-heading">
        <div>
          <p className="eyebrow">PUBLISHED CONTENT</p>
          <h1>{settings.title}</h1>
          {settings.description && <p className="page-subtitle">{settings.description}</p>}
        </div>
      </header>
      {slides.length > 0 && <BlogSlider slides={slides} />}
      {posts.length === 0 ? (
        <section className="panel empty-state">
          <h2>No published posts</h2>
          <p>Publish a post to see it in the blog view.</p>
        </section>
      ) : posts.length > 0 ? (
        <section className="blog-preview-list">
          {posts.map((post) => (
            <article key={post.id} className="panel blog-preview-card">
              <p className="eyebrow">{new Date(post.createdAt).toLocaleDateString('en-GB', { dateStyle: 'long' })}</p>
              <h2><Link href={`/dashboard/blog/view/${encodeURIComponent(post.slug)}`}>{post.title}</Link></h2>
              {post.excerpt && <p className="section-copy">{post.excerpt}</p>}
              <Link className="blog-preview-link" href={`/dashboard/blog/view/${encodeURIComponent(post.slug)}`}>Read post</Link>
            </article>
          ))}
        </section>
      ) : slides.length === 0 ? (
        <section className="panel empty-state">
          <h2>No published posts</h2>
          <p>Publish a post to see it in the blog view.</p>
        </section>
      ) : null}
    </>
  );
}
