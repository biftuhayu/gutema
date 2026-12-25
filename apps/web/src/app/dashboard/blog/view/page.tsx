import Link from "next/link";
import { ActionForm } from "@/components/common/ActionForm";
import { EditButton } from "@/components/common/Buttons";
import { DataExportMenu } from "@/components/common/DataExportMenu";
import { api, getBlogSettings } from "@/lib/api";
import type { Post } from "@app/types";
import { createPost } from "../../actions";

export default async function BlogViewPage() {
  const [settings, posts] = await Promise.all([
    getBlogSettings(),
    api<Post[]>("/blog"),
  ]);

  return (
    <div className="blog-view-page">
      <header className="page-heading blog-view-heading">
        <div className="blog-view-media-post">
          <div className="blog-view-media-avatar" aria-hidden="true">
            {settings.title.trim().charAt(0).toUpperCase() || "B"}
          </div>
          <div className="blog-view-media-copy">
            <p className="blog-view-media-author">{settings.title}</p>
          {settings.description && (
            <p className="page-subtitle">{settings.description}</p>
          )}
          </div>
        </div>
        <div className="blog-view-heading-actions">
          <div className="blog-view-count" aria-label={`${posts.length} published stories`}>
            <strong>{String(posts.length).padStart(2, "0")}</strong>
            <span>{posts.length === 1 ? "published story" : "published stories"}</span>
          </div>
          <DataExportMenu
            className="blog-view-export"
            title="Published stories"
            sections={[{
              title: "Published stories",
              columns: ["Title", "Author", "Published", "Summary", "Slug"],
              rows: posts.map((post) => [
                post.title,
                post.authorName,
                post.createdAt,
                post.excerpt,
                post.slug,
              ]),
            }]}
          />
          <EditButton
            title=""
            eyebrow="NEW POST"
            dialogClassName="blog-post-dialog"
            buttonLabel=""
            buttonAriaLabel="Write post"
            buttonIcon={(
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
            )}
            buttonClassName="table-add-icon-button"
          >
            <ActionForm action={createPost} submit="Save post">
              <label>
                <span>
                  Title{" "}
                  <span style={{ color: "#dc2626" }} aria-hidden="true">*</span>
                </span>
                <input name="title" required minLength={3} />
              </label>
              <label>
                Summary
                <input
                  name="excerpt"
                  placeholder="One or two sentences shown on the blog page"
                />
              </label>
              <label>
                <span>
                  Post{" "}
                  <span style={{ color: "#dc2626" }} aria-hidden="true">*</span>
                </span>
                <textarea name="content" required />
              </label>
              <label className="inline check">
                <input type="checkbox" name="published" /> Publish now
              </label>
            </ActionForm>
          </EditButton>
        </div>
      </header>
      {posts.length === 0 ? (
        <section className="panel empty-state blog-view-empty">
          <span className="blog-view-empty-mark" aria-hidden="true">✦</span>
          <h2>Your stories will appear here</h2>
          <p>Select the plus button above to start building your blog collection.</p>
        </section>
      ) : (
        <section className="blog-preview-list" aria-label="Published stories">
          {posts.map((post, index) => (
            <article key={post.id} className="panel blog-preview-card">
              <div className="blog-preview-number" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </div>
              <div className="blog-preview-content">
                <div className="blog-preview-meta">
                  <time dateTime={post.createdAt}>
                    {new Date(post.createdAt).toLocaleDateString("en-GB", {
                      dateStyle: "long",
                    })}
                  </time>
                  {post.authorName && <span>By {post.authorName}</span>}
                </div>
                <h2>
                  <Link href={`/dashboard/blog/view/${encodeURIComponent(post.slug)}`}>
                    {post.title}
                  </Link>
                </h2>
                {post.excerpt && <p className="blog-preview-excerpt">{post.excerpt}</p>}
                <Link
                  className="blog-preview-link"
                  href={`/dashboard/blog/view/${encodeURIComponent(post.slug)}`}
                >
                  Read story <span aria-hidden="true">→</span>
                </Link>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
