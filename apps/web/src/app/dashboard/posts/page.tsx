import { ActionForm } from '@/components/ActionForm';
import { DeleteButton } from '@/components/Buttons';
import { api, getMe } from '@/lib/api';
import type { Post } from '@/lib/types';
import { createPost, deletePost, togglePost } from '../actions';

export default async function PostsPage() {
  const [me, posts] = await Promise.all([getMe(), api<Post[]>('/posts')]);
  return (
    <>
      <h1>Blog posts</h1>
      <section className="panel">
        <h2>Write a post</h2>
        <ActionForm action={createPost} submit="Save post">
          <label>Title<input name="title" required minLength={3} /></label>
          <label>Summary<input name="excerpt" placeholder="One or two sentences shown on the blog page" /></label>
          <label>Post<textarea name="content" required /></label>
          <label className="inline check"><input type="checkbox" name="published" /> Publish now so visitors can read it</label>
        </ActionForm>
      </section>

      <section className="panel scroll">
        {posts.length === 0 ? <p className="empty">No posts yet. Write your first one above.</p> : (
          <table>
            <thead><tr><th>Title</th><th>Author</th><th>Created</th><th>Visibility</th><th></th><th></th></tr></thead>
            <tbody>{posts.map((p) => (
              <tr key={p.id}>
                <td>{p.title}</td><td>{p.authorName}</td><td>{new Date(p.createdAt).toLocaleDateString('en-GB')}</td>
                <td><span className="badge">{p.published ? 'Published' : 'Draft'}</span></td>
                <td><form action={togglePost.bind(null, p.id, p.published)}><button className="link">{p.published ? 'Unpublish' : 'Publish'}</button></form></td>
                <td>{me.role === 'admin' && <DeleteButton action={deletePost.bind(null, p.id)} what={p.title} />}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
    </>
  );
}
