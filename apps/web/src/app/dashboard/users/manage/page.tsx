import { ActionForm } from "@/components/common/ActionForm";
import { DeleteButton, EditButton } from "@/components/common/Buttons";
import { CurrentPasswordField } from "@/components/common/CurrentPasswordField";
import { DataExportMenu } from "@/components/common/DataExportMenu";
import { GraphExpandButton } from "@/components/common/GraphExpandButton";
import { ExpandableUserPhoto } from "@/components/users/ExpandableUserPhoto";
import { RegisterAccountDialog } from "@/components/users/RegisterAccountDialog";
import { api, getMe } from "@/lib/api";
import type { User } from "@app/types";
import { createUser, deleteUser, toggleUser, updateUser } from "../../actions";

function UserAccessActionIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      {active ? (
        <path d="m6 6 12 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      ) : (
        <path d="m8 12 2.5 2.5L16 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

function UserEditIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 20h4l11-11a2.1 2.1 0 0 0-3-3L5 17v3Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m14.5 7.5 3 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function UserDeleteIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default async function ManageUsersPage() {
  const [me, users] = await Promise.all([getMe(), api<User[]>("/users")]);

  return (
    <>
      <section className="users-manage-table-section" data-expandable-graph>
        <div className="users-manage-table-toolbar">
          <RegisterAccountDialog
            action={createUser}
            triggerClassName="btn plus-icon-button users-manage-add-button"
            triggerLabel=""
            triggerAriaLabel="Register account"
            triggerIcon={(
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M12 5v14M5 12h14"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            )}
          />
          {users.length > 0 && (
            <>
              <DataExportMenu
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
              <GraphExpandButton viewName="account table" />
            </>
          )}
        </div>
        {users.length === 0 ? (
          <p className="users-manage-empty">No accounts have been registered yet.</p>
        ) : (
          <div className="users-manage-table-wrap">
            <table className="users-manage-table" aria-label="User accounts">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Email</th>
                  <th scope="col">Role</th>
                  <th scope="col">Access</th>
                  <th scope="col">Actions</th>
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
                    <td>
                      <span className={`users-manage-access ${u.permanentlyLocked ? "is-locked" : u.active ? "is-active" : "is-disabled"}`}>
                        {u.permanentlyLocked ? "Locked" : u.active ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td>
                      {u.id !== me.id && (
                        <div className="users-manage-row-actions">
                          <form action={toggleUser.bind(null, u.id, u.active)}>
                            <button className="link action-link">
                              <UserAccessActionIcon active={u.active} />
                              {u.active ? "Disable" : u.permanentlyLocked ? "Unlock" : "Enable"}
                            </button>
                          </form>
                          <EditButton
                            title={`Edit ${u.name}`}
                            eyebrow=""
                            dialogClassName="user-edit-account-dialog"
                            buttonIcon={<UserEditIcon />}
                          >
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
                              className="user-edit-account-form"
                            >
                              <div className="grid user-edit-account-fields">
                                <label>
                                  <span>Name <span className="required-field-marker" aria-hidden="true">*</span></span>
                                  <input
                                    name="name"
                                    required
                                    minLength={2}
                                    defaultValue={u.name}
                                  />
                                </label>
                                <label>
                                  <span>Email <span className="required-field-marker" aria-hidden="true">*</span></span>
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
                                  <small>User must change this password after signing in.</small>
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
                          <DeleteButton
                            action={deleteUser.bind(null, u.id)}
                            what={u.name}
                            buttonIcon={<UserDeleteIcon />}
                          />
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
