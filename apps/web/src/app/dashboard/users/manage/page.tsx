import { DeleteButton } from '@/components/Buttons';
import { ExpandableUserPhoto } from '@/components/ExpandableUserPhoto';
import { api, getMe } from '@/lib/api';
import type { User } from '@/lib/types';
import { deleteUser, toggleUser } from '../../actions';

export default async function ManageUsersPage() {
  const [me, users] = await Promise.all([getMe(), api<User[]>('/users')]);

  return (
    <>
      <header className="page-heading">
        <div>
          <p className="eyebrow">TEAM ACCESS</p>
          <h1>Manage accounts</h1>
          <p className="page-subtitle">View accounts and manage team access.</p>
        </div>
      </header>
      <section className="panel scroll">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Access</th><th></th><th></th><th></th></tr></thead>
          <tbody>{users.map((u) => (
            <tr key={u.id}>
              <td><span className="user-account-cell">
                <ExpandableUserPhoto name={u.name} src={`/dashboard/users/${u.id}/photo`} />
                {u.name}
              </span></td><td>{u.email}</td><td><span className={`badge ${u.role}`}>{u.role}</span></td>
              <td>{u.active ? 'Active' : 'Disabled'}</td>
              <td>{u.id !== me.id && <form action={toggleUser.bind(null, u.id, u.active)}><button className="link">{u.active ? 'Disable' : 'Enable'}</button></form>}</td>
              <td>{u.id !== me.id && <a className="link" href={`/dashboard/users/manage/${u.id}`}>Edit</a>}</td>
              <td>{u.id !== me.id && <DeleteButton action={deleteUser.bind(null, u.id)} what={u.name} />}</td>
            </tr>
          ))}</tbody>
        </table>
      </section>
    </>
  );
}
