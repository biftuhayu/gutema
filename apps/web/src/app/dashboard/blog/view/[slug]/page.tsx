import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BlogPostEngagement as BlogPostEngagementPanel } from '@/components/blog/BlogPostEngagement';
import { DataExportMenu } from '@/components/common/DataExportMenu';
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
      <div className="blog-article-toolbar">
        <Link className="blog-article-back" href="/dashboard/blog/view">
          <span aria-hidden="true">←</span> All blog posts
        </Link>
        <DataExportMenu
          title={post.title}
          sections={[
            {
              title: 'Story',
              columns: ['Title', 'Author', 'Created', 'Updated', 'Summary', 'Content'],
              rows: [[
                post.title,
                post.authorName,
                post.createdAt,
                post.updatedAt ?? post.createdAt,
                post.excerpt,
                post.content,
              ]],
            },
            {
              title: 'Engagement',
              columns: ['Likes', 'Love', 'Dislikes', 'Emoji reactions'],
              rows: [[
                engagement.reactionCounts.like,
                engagement.reactionCounts.love,
                engagement.reactionCounts.dislike,
                JSON.stringify(engagement.reactionCounts.emojis),
              ]],
            },
            {
              title: 'Comments',
              columns: ['Author', 'Comment', 'Created', 'Updated', 'Has photo'],
              rows: engagement.comments.map((comment) => [
                comment.authorName,
                comment.content,
                comment.createdAt,
                comment.updatedAt ?? '',
                comment.hasPhoto ? 'Yes' : 'No',
              ]),
            },
          ]}
        />
      </div>
      <header className="blog-article-header">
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
