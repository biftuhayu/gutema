import { redirect } from 'next/navigation';
import { ActionForm } from '@/components/ActionForm';
import { DeleteButton } from '@/components/Buttons';
import { api, getMe } from '@/lib/api';
import type { User } from '@/lib/types';
import { createUser, deleteUser, toggleUser } from '../actions';

export default async function UsersPage() {
  const me = await getMe();
  if (me.role !== 'admin') redirect('/dashboard'); // admins only
  const users = await api<User[]>('/users');
  return (
    <>
      <h1>Users</h1>
      <section className="panel">
        <h2>Add a user</h2>
        <ActionForm action={createUser} submit="Create user">
          <div className="grid">
            <label>Name<input name="name" required minLength={2} /></label>
            <label>Email<input name="email" type="email" required /></label>
            <label>Temporary password<input name="password" type="password" minLength={8} required autoComplete="new-password" /></label>
            <label>Role
              <select name="role" defaultValue="operator"><option value="operator">Operator</option><option value="admin">Admin</option></select>
            </label>
          </div>
        </ActionForm>
      </section>

      <section className="panel scroll">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Access</th><th></th><th></th></tr></thead>
          <tbody>{users.map((u) => (
            <tr key={u.id}>
              <td>{u.name}</td><td>{u.email}</td><td><span className={`badge ${u.role}`}>{u.role}</span></td>
              <td>{u.active ? 'Active' : 'Disabled'}</td>
              <td>{u.id !== me.id && <form action={toggleUser.bind(null, u.id, u.active)}><button className="link">{u.active ? 'Disable' : 'Enable'}</button></form>}</td>
              <td>{u.id !== me.id && <DeleteButton action={deleteUser.bind(null, u.id)} what={u.name} />}</td>
            </tr>
          ))}</tbody>
        </table>
      </section>
    </>
  );
}
