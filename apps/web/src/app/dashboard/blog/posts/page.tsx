import Link from "next/link";
import { ActionForm } from "@/components/common/ActionForm";
import { DeleteButton, EditButton } from "@/components/common/Buttons";
import { DataExportMenu } from "@/components/common/DataExportMenu";
import { GraphExpandButton } from "@/components/common/GraphExpandButton";
import { api, getMe } from "@/lib/api";
import type { Post } from "@app/types";
import {
  deletePost,
  togglePost,
  updateBlogPost,
} from "../../actions";

export default async function BlogPostsPage() {
  const [me, posts] = await Promise.all([
    getMe(),
    api<Post[]>("/posts"),
  ]);

  return (
    <div className="blog-posts-page">
      <section className="panel" data-expandable-graph>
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
          <div className="blog-posts-table-scroll">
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
          </div>
        )}
      </section>
    </div>
  );
}
