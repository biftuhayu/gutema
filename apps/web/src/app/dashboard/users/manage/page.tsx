import { ActionForm } from "@/components/common/ActionForm";
import { DeleteButton, EditButton } from "@/components/common/Buttons";
import { CurrentPasswordField } from "@/components/common/CurrentPasswordField";
import { DataExportMenu } from "@/components/common/DataExportMenu";
import { ExpandableUserPhoto } from "@/components/users/ExpandableUserPhoto";
import { RegisterAccountDialog } from "@/components/users/RegisterAccountDialog";
import { api, getMe } from "@/lib/api";
import type { User } from "@app/types";
import { createUser, deleteUser, toggleUser, updateUser } from "../../actions";

export default async function ManageUsersPage() {
  const [me, users] = await Promise.all([getMe(), api<User[]>("/users")]);

  return (
    <>
      <header className="page-heading">
        <div>
          <h2>Manage accounts</h2>
        </div>
        <DataExportMenu
          className="users-manage-export"
          title="User accounts"
          sections={[{
            title: "Accounts",
            columns: ["Name", "Email", "Role", "Access", "Created"],
            rows: users.map((user) => [
              user.name,
              user.email,
              user.role,
              user.active ? "Active" : "Disabled",
              user.createdAt,
            ]),
          }]}
        />
        <RegisterAccountDialog action={createUser} />
      </header>
      <section className="panel scroll">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Access</th>
              <th></th>
              <th></th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  <span className="user-account-cell">
                    <ExpandableUserPhoto
                      name={u.name}
                      src={`/dashboard/users/${u.id}/photo`}
                      allowUpload={false}
                    />
                    {u.name}
                  </span>
                </td>
                <td>{u.email}</td>
                <td>
                  <span className={`badge ${u.role}`}>{u.role}</span>
                </td>
                <td>{u.active ? "Active" : "Disabled"}</td>
                <td>
                  {u.id !== me.id && (
                    <form action={toggleUser.bind(null, u.id, u.active)}>
                      <button className="link">
                        {u.active ? "Disable" : "Enable"}
                      </button>
                    </form>
                  )}
                </td>
                <td>
                  {u.id !== me.id && (
                    <EditButton title={`Edit ${u.name}`} eyebrow="">
                      <div className="user-photo-edit-row">
                        <ExpandableUserPhoto
                          name={u.name}
                          src={`/dashboard/users/${u.id}/photo`}
                        />
                        <div>
                          <h2>Profile photo</h2>
                          <p className="section-copy">
                            Select the photo to view or upload a replacement.
                          </p>
                        </div>
                      </div>
                      <ActionForm
                        action={updateUser.bind(null, u.id)}
                        submit="Save changes"
                        resetOnSuccess={false}
                      >
                        <div className="grid">
                          <label>
                            Name
                            <input
                              name="name"
                              required
                              minLength={2}
                              defaultValue={u.name}
                            />
                          </label>
                          <label>
                            Email
                            <input
                              name="email"
                              type="email"
                              required
                              defaultValue={u.email}
                            />
                          </label>
                          <label>
                            New password
                            <input
                              name="password"
                              type="password"
                              minLength={8}
                              autoComplete="new-password"
                              placeholder="Leave blank to keep current password"
                            />
                          </label>
                          <label>
                            Role
                            <select name="role" defaultValue={u.role}>
                              <option value="operator">Operator</option>
                              <option value="admin">Admin</option>
                            </select>
                          </label>
                          <CurrentPasswordField />
                        </div>
                      </ActionForm>
                    </EditButton>
                  )}
                </td>
                <td>
                  {u.id !== me.id && (
                    <DeleteButton
                      action={deleteUser.bind(null, u.id)}
                      what={u.name}
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
