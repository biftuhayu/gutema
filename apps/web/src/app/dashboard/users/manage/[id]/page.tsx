import { notFound, redirect } from 'next/navigation';
import { ActionForm } from '@/components/common/ActionForm';
import { CurrentPasswordField } from '@/components/common/CurrentPasswordField';
import { DataExportMenu } from '@/components/common/DataExportMenu';
import { ExpandableUserPhoto } from '@/components/users/ExpandableUserPhoto';
import { api, getMe } from '@/lib/api';
import type { User } from '@app/types';
import { updateUser } from '../../../actions';

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: idParam } = await params;
  const id = Number(idParam);
  if (!Number.isInteger(id) || id < 1) notFound();

  const [me, users] = await Promise.all([getMe(), api<User[]>('/users')]);
  const user = users.find((item) => item.id === id);
  if (!user) notFound();
  if (user.id === me.id) redirect('/dashboard/users/manage');

  return (
    <>
      <header className="page-heading">
        <div>
          <p className="eyebrow">TEAM ACCESS</p>
          <h1>Edit account</h1>
          <p className="page-subtitle">Update {user.name}’s account details and access.</p>
        </div>
        <DataExportMenu
          title={`${user.name} account`}
          sections={[{
            title: "Account details",
            columns: ["Name", "Email", "Role", "Access", "Created"],
            rows: [[user.name, user.email, user.role, user.active ? "Active" : "Disabled", user.createdAt]],
          }]}
        />
      </header>
      <section className="panel">
        <div className="user-photo-edit-row">
          <ExpandableUserPhoto name={user.name} src={`/dashboard/users/${user.id}/photo`} />
          <div>
            <h2>Profile photo</h2>
            <p className="section-copy">Select the photo to view or upload a replacement.</p>
          </div>
        </div>
        <ActionForm action={updateUser.bind(null, user.id)} submit="Save changes" resetOnSuccess={false}>
          <div className="grid">
            <label>Name<input name="name" required minLength={2} defaultValue={user.name} /></label>
            <label>Email<input name="email" type="email" required defaultValue={user.email} /></label>
            <label>New password<input name="password" type="password" minLength={8} autoComplete="new-password" placeholder="Leave blank to keep current password" /></label>
            <label>Role
              <select name="role" defaultValue={user.role}>
                <option value="operator">Operator</option><option value="admin">Admin</option>
              </select>
            </label>
            <CurrentPasswordField />
          </div>
        </ActionForm>
        <a className="link" href="/dashboard/users/manage">Cancel</a>
      </section>
    </>
  );
}
