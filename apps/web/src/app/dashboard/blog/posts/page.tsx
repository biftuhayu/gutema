import { ActionForm } from '@/components/ActionForm';
import { DeleteButton } from '@/components/Buttons';
import { api, getMe } from '@/lib/api';
import type { Post } from '@/lib/types';
import { createPost, deletePost, togglePost } from '../../actions';

export default async function BlogPostsPage() {
  const [me, posts] = await Promise.all([getMe(), api<Post[]>('/posts')]);

  return (
    <div className="blog-posts-page">
      <header className="page-heading">
        <div>
          <p className="eyebrow">CONTENT MANAGEMENT</p>
          <h1>Blog posts</h1>
          <p className="page-subtitle">Write posts and manage their publication status.</p>
        </div>
      </header>
      <section className="panel">
        <h2>Write a post</h2>
        <ActionForm action={createPost} submit="Save post">
          <label>Title<input name="title" required minLength={3} /></label>
          <label>Summary<input name="excerpt" placeholder="One or two sentences shown on the blog page" /></label>
          <label>Post<textarea name="content" required /></label>
          <label className="inline check"><input type="checkbox" name="published" /> Publish now</label>
        </ActionForm>
      </section>

      <section className="panel scroll">
        <h2>Manage posts</h2>
        {posts.length === 0 ? <p className="empty">No posts yet. Write your first one above.</p> : (
          <table>
            <thead><tr><th>Title</th><th>Author</th><th>Created</th><th>Visibility</th><th></th><th></th></tr></thead>
            <tbody>{posts.map((post) => (
              <tr key={post.id}>
                <td>{post.title}</td>
                <td>{post.authorName}</td>
                <td>{new Date(post.createdAt).toLocaleDateString('en-GB')}</td>
                <td><span className="badge">{post.published ? 'Published' : 'Draft'}</span></td>
                <td><form action={togglePost.bind(null, post.id, post.published)}><button className="link">{post.published ? 'Unpublish' : 'Publish'}</button></form></td>
                <td>{me.role === 'admin' && <DeleteButton action={deletePost.bind(null, post.id)} what={post.title} />}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
    </div>
  );
}
