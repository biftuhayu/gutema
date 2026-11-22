import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BlogPostEngagement as BlogPostEngagementPanel } from '@/components/blog/BlogPostEngagement';
import { api, getMe } from '@/lib/api';
import type { BlogPostEngagement, Post } from '@app/types';

export default async function DashboardBlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await api<Post>(`/blog/${encodeURIComponent(slug)}`).catch(() => null);
  if (!post) notFound();
  const [engagement, me] = await Promise.all([
    api<BlogPostEngagement>(`/posts/${post.id}/engagement`),
    getMe(),
  ]);
  const paragraphs = post.content.trim().split(/\n\s*\n/).filter(Boolean);
  const wordCount = post.content.trim().split(/\s+/).filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 200));
  const publishedDate = new Date(post.createdAt);

  return (
    <article className="panel blog-article">
      <header className="blog-article-header">
        <Link className="blog-article-back" href="/dashboard/blog/view">
          <span aria-hidden="true">←</span> All blog posts
        </Link>
        <div className="blog-article-heading">
          <div className="blog-article-title">
            <h1>{post.title}</h1>
          </div>
          <div className="blog-article-details">
            {post.excerpt && <p className="blog-article-excerpt">{post.excerpt}</p>}
            <div className="blog-article-meta">
              {post.authorName && <span>By {post.authorName}</span>}
              <time dateTime={post.createdAt}>
                {publishedDate.toLocaleDateString('en-GB', { dateStyle: 'long' })}
              </time>
              <span>{readingMinutes} min read</span>
            </div>
          </div>
        </div>
      </header>
      <div className="blog-article-body">
        {paragraphs.length > 0
          ? paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)
          : <p className="blog-article-empty">This post has no content yet.</p>}
      </div>
      <BlogPostEngagementPanel
        postId={post.id}
        slug={slug}
        postTitle={post.title}
        postExcerpt={post.excerpt}
        commenterName={me.name}
        currentUserId={me.id}
        currentUserRole={me.role}
        engagement={engagement}
      />
      <footer className="blog-article-footer">
        <p>Want to read more?</p>
        <Link href="/dashboard/blog/view">Explore all posts</Link>
      </footer>
    </article>
  );
}
