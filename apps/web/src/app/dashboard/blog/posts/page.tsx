import Link from "next/link";
import { ActionForm } from "@/components/common/ActionForm";
import { DeleteButton, EditButton } from "@/components/common/Buttons";
import { DataExportMenu } from "@/components/common/DataExportMenu";
import { GraphExpandButton } from "@/components/common/GraphExpandButton";
import { api, getMe } from "@/lib/api";
import type { BlogIdea, Post } from "@app/types";
import {
  createBlogIdea,
  deleteBlogIdea,
  deletePost,
  togglePost,
  updateBlogIdea,
  updateBlogPost,
} from "../../actions";

export default async function BlogPostsPage() {
  const [me, posts, ideas] = await Promise.all([
    getMe(),
    api<Post[]>("/posts"),
    api<BlogIdea[]>("/blog-ideas"),
  ]);

  return (
    <div className="blog-posts-page">
      <section className="panel scroll" data-expandable-graph>
        <div className="blog-posts-heading">
          <h2>Manage posts</h2>
          <div className="blog-posts-heading-actions">
            <DataExportMenu
              className="blog-posts-export"
              title="Blog posts"
              sections={[{
                title: "Post list",
                columns: ["Title", "Author", "Created", "Updated", "Visibility", "Summary"],
                rows: posts.map((post) => [
                  post.title,
                  post.authorName,
                  post.createdAt,
                  post.updatedAt ?? post.createdAt,
                  post.published ? "Published" : "Draft",
                  post.excerpt,
                ]),
              }]}
            />
            <GraphExpandButton viewName="manage posts table" />
          </div>
        </div>
        <p className="blog-posts-hint">Published posts appear on the public blog; drafts stay hidden.</p>
        {posts.length === 0 ? (
          <p className="empty">
            No posts yet. <Link href="/dashboard/blog/view">Write your first one from Blog view.</Link>
          </p>
        ) : (
          <table className="blog-posts-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Author</th>
                <th>Created</th>
                <th>Updated</th>
                <th>Visibility</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {posts.map((post) => (
                <tr key={post.id}>
                  <td>{post.title}</td>
                  <td>{post.authorName}</td>
                  <td>
                    {new Date(post.createdAt).toLocaleDateString("en-GB")}
                  </td>
                  <td>
                    <time dateTime={post.updatedAt ?? post.createdAt}>
                      {new Date(post.updatedAt ?? post.createdAt).toLocaleString("en-GB", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: "Africa/Addis_Ababa",
                      })}
                    </time>
                  </td>
                  <td>
                    <span className={`badge blog-post-status ${post.published ? "is-published" : "is-draft"}`}>
                      {post.published ? "Published" : "Draft"}
                    </span>
                  </td>
                  <td>
                    <div className="blog-post-actions">
                      {post.createdById === me.id && (
                        <EditButton
                          title="Edit post"
                          eyebrow="POST"
                          dialogClassName="blog-post-edit-dialog"
                          buttonClassName="link action-link"
                        >
                          <ActionForm
                            action={updateBlogPost.bind(null, post.id, post.slug)}
                            submit="Save changes"
                          >
                            <label>
                              Title
                              <input name="title" required minLength={3} defaultValue={post.title} />
                            </label>
                            <label>
                              Summary
                              <input name="excerpt" defaultValue={post.excerpt} />
                            </label>
                            <label>
                              Post
                              <textarea name="content" required defaultValue={post.content} />
                            </label>
                          </ActionForm>
                        </EditButton>
                      )}
                      <form action={togglePost.bind(null, post.id, post.published)}>
                        <button className="blog-post-publish-button">
                          {post.published ? "Unpublish" : "Publish"}
                        </button>
                      </form>
                      {(me.role === "admin" || post.createdById === me.id) && (
                        <DeleteButton
                          action={deletePost.bind(null, post.id)}
                          what={post.title}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="panel blog-ideas-panel" aria-labelledby="blog-ideas-title">
        <header className="blog-ideas-heading">
          <div>
            <h2 id="blog-ideas-title">Missed ideas</h2>
            <p className="blog-ideas-hint">Save possible stories here and develop them into posts when ready.</p>
          </div>
          <div className="blog-ideas-heading-actions">
            <span className="blog-ideas-count">
              {ideas.length} {ideas.length === 1 ? "idea" : "ideas"}
            </span>
            <EditButton
              title="Add a missed idea"
              eyebrow="IDEA BACKLOG"
              dialogClassName="blog-idea-dialog"
              buttonLabel=""
              buttonAriaLabel="Add a missed idea"
              buttonIcon={(
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              )}
              buttonClassName="table-add-icon-button"
            >
              <ActionForm action={createBlogIdea} submit="Save idea" className="stack blog-idea-form">
                <label>
                  Title
                  <input name="title" maxLength={255} required />
                </label>
                <label>
                  Notes
                  <textarea name="notes" maxLength={2000} rows={4} placeholder="What should this post cover?" />
                </label>
              </ActionForm>
            </EditButton>
          </div>
        </header>

        {ideas.length > 0 ? (
          <div className="blog-ideas-list">
            {ideas.map((idea) => (
              <article className="blog-idea-card" key={idea.id}>
                <div className="blog-idea-card-heading">
                  <div>
                    <h3>{idea.title}</h3>
                    <time dateTime={idea.createdAt}>
                      Added {new Date(idea.createdAt).toLocaleDateString("en-GB")}
                    </time>
                  </div>
                  <div className="blog-idea-actions">
                    <EditButton
                      title="Edit missed idea"
                      eyebrow="IDEA BACKLOG"
                      dialogClassName="blog-idea-dialog"
                      buttonClassName="link action-link"
                    >
                      <ActionForm
                        action={updateBlogIdea.bind(null, idea.id)}
                        submit="Save changes"
                        className="stack blog-idea-form"
                      >
                        <label>
                          Title
                          <input name="title" maxLength={255} defaultValue={idea.title} required />
                        </label>
                        <label>
                          Notes
                          <textarea name="notes" maxLength={2000} rows={4} defaultValue={idea.notes ?? ""} />
                        </label>
                      </ActionForm>
                    </EditButton>
                    <DeleteButton
                      action={deleteBlogIdea.bind(null, idea.id)}
                      what={idea.title}
                    />
                  </div>
                </div>
                {idea.notes ? (
                  <p className="blog-idea-notes">{idea.notes}</p>
                ) : (
                  <p className="blog-idea-notes is-empty">No notes yet.</p>
                )}
              </article>
            ))}
          </div>
        ) : (
          <p className="blog-ideas-empty">
            No ideas saved yet. Capture a topic here before turning it into a blog post.
          </p>
        )}
      </section>
    </div>
  );
}
